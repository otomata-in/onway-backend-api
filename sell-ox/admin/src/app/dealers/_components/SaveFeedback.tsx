import { ErrorNote, SuccessNote } from './Feedback';
import type { SaveDealer } from './useSaveDealer';

export function SaveFeedback({ state }: { readonly state: SaveDealer }) {
  return (
    <>
      {state.error ? <ErrorNote>{state.error}</ErrorNote> : null}
      {state.outdated ? (
        <button
          type="button"
          className="dl-button"
          disabled={state.busy}
          onClick={() => void state.reload()}
        >
          Reload dealer
        </button>
      ) : null}
      {state.reloaded ? <SuccessNote>Dealer reloaded. Check and save again.</SuccessNote> : null}
    </>
  );
}
