'use client';

import { useState, type FormEvent } from 'react';
import { button, card, input, wrapRow } from '../importsStyles';
import type { OperatorSession } from '../useOperatorSession';

/** Opens by itself when there is no token, because nothing else on the page works without one. */
export function OperatorTokenBar({
  session,
}: {
  readonly session: OperatorSession;
}) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState('');
  const shown = session.ready && (open || !session.token);

  const save = (event: FormEvent) => {
    event.preventDefault();
    session.saveToken(value);
    setValue('');
    setOpen(false);
  };

  return (
    <>
      <div style={wrapRow(8)}>
        <button
          type="button"
          aria-expanded={shown}
          onClick={() => setOpen((prev) => !prev)}
          style={button('plain')}
        >
          {session.token ? 'Change operator token' : 'Set operator token'}
        </button>
      </div>
      {shown ? (
        <form
          onSubmit={save}
          aria-label="Operator token"
          style={{ ...card, ...wrapRow(10), flexBasis: '100%' }}
        >
          <label style={{ flex: '1 1 300px', fontSize: '13px' }}>
            Paste your moderator or admin token
            <input
              type="password"
              autoComplete="off"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              style={{ ...input, marginTop: '6px' }}
            />
          </label>
          <button type="submit" style={button('primary')}>
            Save token
          </button>
        </form>
      ) : null}
    </>
  );
}
