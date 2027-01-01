'use client';

import { useId, useState, type FormEvent } from 'react';
import {
  ACTION_RULES,
  IMPORT_ACTIONS,
  countWithoutReadyPhoto,
  formatRows,
  type ActionPlan,
  type ImportAction,
} from '../importsModel';
import {
  button,
  card,
  checkboxLabel,
  input,
  muted,
  stack,
  wrapRow,
} from '../importsStyles';
import { Field } from './Field';

export interface ActionExtras {
  readonly note?: string;
  readonly reason?: string;
  readonly includeListingsWithChats?: boolean;
}

type PanelAction = 'REJECT' | 'PUBLISH' | 'UNDO';

const needsPanel = (action: ImportAction): action is PanelAction =>
  action === 'REJECT' || action === 'PUBLISH' || action === 'UNDO';

export function ActionBar({
  plans,
  selectedCount,
  busy,
  onRun,
  onClearSelection,
}: {
  readonly plans: Readonly<Record<ImportAction, ActionPlan>>;
  readonly selectedCount: number;
  readonly busy: boolean;
  /** Resolves to true when the request worked, even if some rows failed. */
  readonly onRun: (plan: ActionPlan, extras: ActionExtras) => Promise<boolean>;
  readonly onClearSelection: () => void;
}) {
  const [panel, setPanel] = useState<PanelAction | null>(null);
  const baseId = useId();

  const start = (action: ImportAction) => {
    if (needsPanel(action)) {
      setPanel((prev) => (prev === action ? null : action));
      return;
    }
    setPanel(null);
    void onRun(plans[action], {});
  };

  const confirm = async (plan: ActionPlan, extras: ActionExtras) => {
    if (await onRun(plan, extras)) {
      setPanel(null);
    }
  };

  const applyUpdates = plans.APPLY.targets.filter(
    (item) => item.operation === 'UPDATE',
  ).length;

  return (
    <section
      aria-label="Actions"
      aria-busy={busy}
      style={{ ...card, ...stack(14) }}
    >
      <div style={wrapRow(10)}>
        <span style={{ fontSize: '13px', fontWeight: 600 }} role="status">
          {selectedCount > 0
            ? `${formatRows(selectedCount)} selected. Actions use the selected rows they fit.`
            : 'Nothing selected. Actions use every row in this import that they fit.'}
        </span>
        {selectedCount > 0 ? (
          <button
            type="button"
            onClick={onClearSelection}
            style={button('plain')}
          >
            Clear selection
          </button>
        ) : null}
      </div>

      <div style={{ ...wrapRow(10), alignItems: 'flex-start' }}>
        {IMPORT_ACTIONS.map((action) => {
          const plan = plans[action];
          const disabled = busy || plan.blockedReason !== null;
          const reasonId = `${baseId}-${action}`;
          return (
            <div key={action} style={{ ...stack(4), maxWidth: '170px' }}>
              <button
                type="button"
                disabled={disabled}
                aria-describedby={plan.blockedReason ? reasonId : undefined}
                aria-expanded={needsPanel(action) ? panel === action : undefined}
                onClick={() => start(action)}
                style={button(
                  action === 'UNDO' || action === 'REJECT'
                    ? 'danger'
                    : action === 'RECHECK' || action === 'REOPEN'
                      ? 'plain'
                      : 'primary',
                  disabled,
                )}
              >
                {ACTION_RULES[action].label} ({plan.count})
              </button>
              {plan.blockedReason ? (
                <span id={reasonId} style={{ ...muted, fontSize: '11px' }}>
                  {plan.blockedReason}
                </span>
              ) : null}
            </div>
          );
        })}
      </div>

      {plans.APPLY.blockedReason === null ? (
        <p style={muted}>
          Write to database:{' '}
          {formatRows(plans.APPLY.count - applyUpdates)} will become private
          drafts
          {applyUpdates > 0
            ? `, and ${formatRows(applyUpdates)} will change an ad that already exists.`
            : '.'}
        </p>
      ) : null}

      {panel ? (
        <ActionPanel
          // Ticking different rows clears the photo confirmation, which was about other photos.
          key={
            panel === 'PUBLISH'
              ? plans.PUBLISH.targets.map((item) => item.id).join()
              : panel
          }
          action={panel}
          plan={plans[panel]}
          busy={busy}
          onConfirm={(extras) => void confirm(plans[panel], extras)}
          onCancel={() => setPanel(null)}
        />
      ) : null}
    </section>
  );
}

export function ActionPanel({
  action,
  plan,
  busy,
  onConfirm,
  onCancel,
}: {
  readonly action: PanelAction;
  readonly plan: ActionPlan;
  readonly busy: boolean;
  readonly onConfirm: (extras: ActionExtras) => void;
  readonly onCancel: () => void;
}) {
  const [text, setText] = useState('');
  const [checked, setChecked] = useState(false);
  const trimmed = text.trim();
  const ready =
    plan.blockedReason === null &&
    (action === 'PUBLISH'
      ? checked
      : action === 'UNDO'
        ? trimmed.length >= 3
        : true);
  const rows = formatRows(plan.count);
  const noPhotos = countWithoutReadyPhoto(plan.targets);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!ready || busy) {
      return;
    }
    onConfirm(
      action === 'UNDO'
        ? { reason: trimmed, includeListingsWithChats: checked }
        : action === 'REJECT' && trimmed
          ? { note: trimmed }
          : {},
    );
  };

  const title =
    action === 'UNDO' && plan.scope === 'ALL'
      ? `Undo the whole import: ${rows}`
      : `${ACTION_RULES[action].label} ${rows}`;

  return (
    <form
      onSubmit={submit}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          onCancel();
        }
      }}
      aria-label={title}
      style={{
        ...stack(12),
        padding: '14px',
        borderRadius: '10px',
        border: '1px solid #475569',
        backgroundColor: '#0F172A',
      }}
    >
      <strong style={{ fontSize: '14px' }}>{title}</strong>

      {action === 'PUBLISH' ? (
        <>
          {noPhotos > 0 ? (
            <p style={{ ...muted, color: '#FDE68A' }}>
              Warning: {formatRows(noPhotos)} without a ready photo.
            </p>
          ) : null}
          <label style={checkboxLabel}>
            <input
              type="checkbox"
              autoFocus
              checked={checked}
              onChange={(event) => setChecked(event.target.checked)}
            />
            I checked that the photos are the seller&apos;s originals with no
            other site&apos;s watermark
          </label>
        </>
      ) : null}

      {action === 'REJECT' ? (
        <Field label="Note (optional)">
          {(props) => (
            <input
              {...props}
              autoFocus
              maxLength={500}
              value={text}
              onChange={(event) => setText(event.target.value)}
              style={input}
            />
          )}
        </Field>
      ) : null}

      {action === 'UNDO' ? (
        <>
          <p style={muted}>
            New ads are removed and changed ads get their earlier values back.
            Sold or reserved ads are skipped.
          </p>
          <Field label="Reason (required)" hint="At least 3 characters.">
            {(props) => (
              <input
                {...props}
                autoFocus
                required
                maxLength={500}
                value={text}
                onChange={(event) => setText(event.target.value)}
                style={input}
              />
            )}
          </Field>
          <label style={checkboxLabel}>
            <input
              type="checkbox"
              checked={checked}
              onChange={(event) => setChecked(event.target.checked)}
            />
            Also undo ads where buyers have already started a chat
          </label>
        </>
      ) : null}

      <div style={wrapRow(8)}>
        <button
          type="submit"
          disabled={!ready || busy}
          style={button(
            action === 'PUBLISH' ? 'primary' : 'danger',
            !ready || busy,
          )}
        >
          {busy ? 'Working...' : `${ACTION_RULES[action].label} ${rows}`}
        </button>
        <button type="button" onClick={onCancel} style={button('plain')}>
          Cancel
        </button>
      </div>
    </form>
  );
}
