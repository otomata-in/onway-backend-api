'use client';

import {
  MVP_CATEGORY_KEYS,
  type ItemCondition,
  type ListingImportItemDto,
  type ListingType,
  type UpdateListingImportItemBody,
} from '@sellox/contracts';
import { useId, useState, type FormEvent } from 'react';
import {
  CONDITION_LABELS,
  ITEM_FIELD_LABELS,
  LISTING_TYPE_LABELS,
  buildItemPatch,
  canEditItem,
  draftFromRow,
  rebaseDraft,
  type FieldErrors,
  type ItemDraft,
} from '../importsModel';
import {
  button,
  checkboxLabel,
  codeInput,
  input,
  muted,
  notice,
  stack,
  wrapRow,
} from '../importsStyles';
import { Field } from './Field';

export function ItemEditor({
  item,
  busy,
  onSave,
}: {
  readonly item: ListingImportItemDto;
  readonly busy: boolean;
  /** Resolves to the saved row, or null when it was not saved. */
  readonly onSave: (
    item: ListingImportItemDto,
    body: UpdateListingImportItemBody,
  ) => Promise<ListingImportItemDto | null>;
}) {
  const [base, setBase] = useState(item);
  const [draft, setDraft] = useState<ItemDraft>(() => draftFromRow(item.row));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const categoriesId = useId();
  const editable = canEditItem(item);

  // The row can get a newer version from the server while it is being edited. Edits are carried
  // over by themselves unless the same field was changed on both sides.
  let conflicts: readonly string[] = [];
  if (item.version !== base.version && !saving) {
    const rebased = rebaseDraft(draft, base.row, item.row);
    conflicts = rebased.conflicts;
    if (conflicts.length === 0) {
      setBase(item);
      setDraft(rebased.draft);
    }
  }

  const resolve = (keepMine: boolean) => {
    setDraft(
      keepMine
        ? rebaseDraft(draft, base.row, item.row).draft
        : draftFromRow(item.row),
    );
    setBase(item);
    setErrors({});
  };

  const set = <K extends keyof ItemDraft>(key: K, value: ItemDraft[K]) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy || !editable || conflicts.length > 0) {
      return;
    }
    const built = buildItemPatch(base, draft);
    setErrors(built.ok ? {} : built.errors);
    if (built.ok) {
      setSaving(true);
      const saved = await onSave(item, built.body);
      if (saved) {
        setBase(saved);
        setDraft(draftFromRow(saved.row));
      }
      setSaving(false);
    }
  };

  const textField = (
    key: 'title' | 'priceInr' | 'locality' | 'lat' | 'lng' | 'sourceUrl' | 'sellerPhone' | 'categoryKey',
    options: {
      readonly hint?: string;
      readonly list?: string;
      readonly inputMode?: 'numeric' | 'decimal' | 'tel' | 'url';
    } = {},
  ) => (
    <Field
      label={ITEM_FIELD_LABELS[key]}
      hint={options.hint}
      error={errors[key]}
    >
      {(props) => (
        <input
          {...props}
          autoComplete="off"
          list={options.list}
          inputMode={options.inputMode}
          value={draft[key]}
          onChange={(event) => set(key, event.target.value)}
          style={input}
        />
      )}
    </Field>
  );

  return (
    <form
      onSubmit={(event) => void submit(event)}
      noValidate
      aria-label={`Edit row ${item.rowNumber}`}
      style={stack(14)}
    >
      {!editable ? (
        <p style={muted}>
          {item.status === 'UNDONE'
            ? 'Reopen this row to edit it.'
            : 'This row is already in the database. To change it here, undo it and reopen it.'}
        </p>
      ) : null}
      {conflicts.length > 0 ? (
        <div role="alert" style={{ ...notice('warning'), ...stack(10) }}>
          <span>
            This row was changed while you were editing. Changed in both places:{' '}
            {conflicts.join(', ')}.
          </span>
          <span style={wrapRow(8)}>
            <button
              type="button"
              onClick={() => resolve(true)}
              style={button('primary')}
            >
              Keep my edits
            </button>
            <button
              type="button"
              onClick={() => resolve(false)}
              style={button('plain')}
            >
              Use the new values
            </button>
          </span>
        </div>
      ) : null}

      <fieldset
        disabled={!editable || saving}
        style={{
          ...stack(14),
          border: 0,
          margin: 0,
          padding: 0,
          minWidth: 0,
          opacity: editable ? 1 : 0.6,
        }}
      >
        <legend style={{ ...muted, padding: 0, marginBottom: '8px' }}>
          Details of row {item.rowNumber}
        </legend>
        {textField('title')}
        <Field
          label={ITEM_FIELD_LABELS.description}
          error={errors['description']}
        >
          {(props) => (
            <textarea
              {...props}
              rows={5}
              value={draft.description}
              onChange={(event) => set('description', event.target.value)}
              style={{ ...input, resize: 'vertical' }}
            />
          )}
        </Field>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
            gap: '14px',
          }}
        >
          {textField('categoryKey', { list: categoriesId })}
          <datalist id={categoriesId}>
            {MVP_CATEGORY_KEYS.map((key) => (
              <option key={key} value={key} />
            ))}
          </datalist>
          <Field label={ITEM_FIELD_LABELS.listingType}>
            {(props) => (
              <select
                {...props}
                value={draft.listingType}
                onChange={(event) =>
                  set('listingType', event.target.value as ListingType)
                }
                style={input}
              >
                {Object.entries(LISTING_TYPE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            )}
          </Field>
          {textField('priceInr', { inputMode: 'numeric' })}
          <Field label={ITEM_FIELD_LABELS.condition}>
            {(props) => (
              <select
                {...props}
                value={draft.condition}
                onChange={(event) =>
                  set('condition', event.target.value as ItemCondition | '')
                }
                style={input}
              >
                <option value="">Not set</option>
                {Object.entries(CONDITION_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            )}
          </Field>
          {textField('locality')}
          {textField('lat', { inputMode: 'decimal' })}
          {textField('lng', { inputMode: 'decimal' })}
          {textField('sellerPhone', {
            inputMode: 'tel',
            hint: item.seller
              ? `Seller is ${item.seller.displayName}. Fill in only to change the seller.`
              : 'The seller needs a Sell-Ox account with this number.',
          })}
          {textField('sourceUrl', { inputMode: 'url' })}
        </div>
        <label style={checkboxLabel}>
          <input
            type="checkbox"
            checked={draft.negotiable}
            onChange={(event) => set('negotiable', event.target.checked)}
          />
          {ITEM_FIELD_LABELS.negotiable}
        </label>
        <Field
          label={`${ITEM_FIELD_LABELS.attributes} (JSON)`}
          hint='Details for this category, for example {"brand": "LG", "age_years": 2}.'
          error={errors['attributes']}
        >
          {(props) => (
            <textarea
              {...props}
              rows={6}
              spellCheck={false}
              value={draft.attributes}
              onChange={(event) => set('attributes', event.target.value)}
              style={codeInput}
            />
          )}
        </Field>
      </fieldset>

      {errors['form'] ? (
        <p role="alert" style={{ ...muted, color: '#FDE68A' }}>
          {errors['form']}
        </p>
      ) : null}
      {editable ? (
        <div>
          <button
            type="submit"
            disabled={busy || conflicts.length > 0}
            style={button('primary', busy || conflicts.length > 0)}
          >
            {busy ? 'Working...' : 'Save and re-check this row'}
          </button>
        </div>
      ) : null}
    </form>
  );
}
