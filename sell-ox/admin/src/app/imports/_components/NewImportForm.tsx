'use client';

import {
  LISTING_IMPORT_MAX_CONTENT_CHARS,
  LISTING_IMPORT_MAX_ROWS,
  type CreateListingImportBody,
  type ListingImportFormat,
  type ListingImportOrigin,
  type ListingImportPermission,
} from '@sellox/contracts';
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  EMPTY_IMPORT_DRAFT,
  ORIGIN_LABELS,
  PERMISSION_LABELS,
  buildCreateBody,
  buildCsvTemplate,
  describeError,
  type FieldErrors,
  type NewImportDraft,
} from '../importsModel';
import {
  button,
  card,
  checkboxLabel,
  codeInput,
  heading2,
  input,
  muted,
  notice,
  stack,
  wrapRow,
} from '../importsStyles';
import { Field } from './Field';

const FORMATS: readonly {
  readonly value: ListingImportFormat;
  readonly label: string;
  readonly hint: string;
  readonly placeholder: string;
}[] = [
  {
    value: 'PASTE',
    label: 'Paste text',
    hint: 'Put a line with only --- between two ads. Use the plain ad text, or lines such as "Title: ..." and "Price: ...".',
    placeholder:
      'Title: LG 7 kg washing machine\nCategory: appliances.washing_machine\nPrice: 12500\nLocality: Pattom\nDescription: Front load, used for two years, working well.\n---\nNext ad...',
  },
  {
    value: 'CSV',
    label: 'CSV',
    hint: 'The first line must hold the column names. Extra details go in columns such as attr.brand.',
    placeholder: 'ref,category,type,title,description,price,...',
  },
  {
    value: 'JSON',
    label: 'JSON',
    hint: 'A list of ads, each with the same names as the CSV columns.',
    placeholder: '[{ "ref": "A-1", "title": "..." }]',
  },
];

const CSV_TEMPLATE_HREF = `data:text/csv;charset=utf-8,${encodeURIComponent(buildCsvTemplate())}`;

export function NewImportForm({
  onCreate,
}: {
  /** Creates the import and leaves the page; throws when it fails. */
  readonly onCreate: (body: CreateListingImportBody) => Promise<void>;
}) {
  const [draft, setDraft] = useState<NewImportDraft>(EMPTY_IMPORT_DRAFT);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  const clearError = (field: string) =>
    setErrors((prev) =>
      Object.fromEntries(Object.entries(prev).filter(([key]) => key !== field)),
    );

  const set = <K extends keyof NewImportDraft>(
    key: K,
    value: NewImportDraft[K],
  ) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    clearError(key);
  };

  const setContent = (format: ListingImportFormat, text: string) => {
    setDraft((prev) => ({
      ...prev,
      content: { ...prev.content, [format]: text },
    }));
    clearError('content');
  };

  const loadFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const { format } = draft;
    const picker = event.target;
    const file = picker.files?.[0];
    if (!file) {
      return;
    }
    try {
      // A UTF-8 character is at most 4 bytes, so anything larger is over the limit for sure.
      const text =
        file.size > LISTING_IMPORT_MAX_CONTENT_CHARS * 4
          ? null
          : await file.text();
      if (text === null || text.length > LISTING_IMPORT_MAX_CONTENT_CHARS) {
        setErrors((prev) => ({
          ...prev,
          content: 'This file is too large. Split it into smaller files.',
        }));
        return;
      }
      setContent(format, text);
    } catch {
      setErrors((prev) => ({
        ...prev,
        content: 'This file could not be read.',
      }));
    } finally {
      // Lets the same file be picked again after it was corrected.
      picker.value = '';
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (savingRef.current) {
      return;
    }
    const built = buildCreateBody(draft);
    setSubmitError(null);
    setErrors(built.ok ? {} : built.errors);
    if (!built.ok) {
      setSubmitError('Nothing was sent. Fix the fields marked with an error.');
      return;
    }
    savingRef.current = true;
    setSaving(true);
    try {
      await onCreate(built.body);
      // Stays locked: the browser is now moving to the new import.
    } catch (error) {
      setSubmitError(describeError(error));
      savingRef.current = false;
      setSaving(false);
    }
  };

  const format = FORMATS.find((entry) => entry.value === draft.format)!;

  return (
    <form
      onSubmit={(event) => void submit(event)}
      noValidate
      aria-labelledby="new-import-heading"
      style={{ ...card, ...stack(16) }}
    >
      <h2 id="new-import-heading" style={heading2}>
        New import
      </h2>
      <p style={muted}>
        This page does not fetch ads from Facebook or any other site. Paste or
        upload what the seller sent you.
      </p>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '14px',
        }}
      >
        <Field label="Name" error={errors['name']}>
          {(props) => (
            <input
              {...props}
              required
              value={draft.name}
              onChange={(event) => set('name', event.target.value)}
              style={input}
            />
          )}
        </Field>
        <Field label="Where the seller advertised">
          {(props) => (
            <select
              {...props}
              value={draft.origin}
              onChange={(event) =>
                set('origin', event.target.value as ListingImportOrigin)
              }
              style={input}
            >
              {Object.entries(ORIGIN_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="How permission was given">
          {(props) => (
            <select
              {...props}
              value={draft.permission}
              onChange={(event) =>
                set('permission', event.target.value as ListingImportPermission)
              }
              style={input}
            >
              {Object.entries(PERMISSION_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field
          label="Seller phone for every row (optional)"
          hint="Used for rows without their own phone. The seller must already have a Sell-Ox account."
          error={errors['sellerPhone']}
        >
          {(props) => (
            <input
              {...props}
              type="tel"
              autoComplete="off"
              value={draft.sellerPhone}
              onChange={(event) => set('sellerPhone', event.target.value)}
              style={input}
            />
          )}
        </Field>
      </div>

      <Field
        label="Permission note"
        hint='How and when the seller agreed, for example "WhatsApp reply, 31 Dec".'
        error={errors['permissionNote']}
      >
        {(props) => (
          <textarea
            {...props}
            required
            rows={2}
            value={draft.permissionNote}
            onChange={(event) => set('permissionNote', event.target.value)}
            style={{ ...input, resize: 'vertical' }}
          />
        )}
      </Field>

      <div style={stack(8)}>
        <label style={checkboxLabel}>
          <input
            type="checkbox"
            required
            checked={draft.permissionConfirmed}
            aria-invalid={errors['permissionConfirmed'] ? true : undefined}
            aria-describedby={
              errors['permissionConfirmed'] ? 'permission-error' : undefined
            }
            onChange={(event) => set('permissionConfirmed', event.target.checked)}
          />
          The seller agreed to have this listed on Sell-Ox (required)
        </label>
        {errors['permissionConfirmed'] ? (
          <span
            id="permission-error"
            style={{ fontSize: '12px', color: '#FECACA' }}
          >
            Error: {errors['permissionConfirmed']}
          </span>
        ) : null}
        <label style={checkboxLabel}>
          <input
            type="checkbox"
            checked={draft.staffMayPublish}
            onChange={(event) => set('staffMayPublish', event.target.checked)}
          />
          The seller said staff may publish for them
        </label>
      </div>

      <div style={stack(10)}>
        <div role="group" aria-label="Format of the ads" style={wrapRow(8)}>
          {FORMATS.map((entry) => (
            <button
              key={entry.value}
              type="button"
              aria-pressed={entry.value === draft.format}
              onClick={() => {
                set('format', entry.value);
                clearError('content');
              }}
              style={button(entry.value === draft.format ? 'active' : 'plain')}
            >
              {entry.label}
            </button>
          ))}
          <a
            href={CSV_TEMPLATE_HREF}
            download="sell-ox-import-template.csv"
            style={{ color: '#38BDF8', fontSize: '13px' }}
          >
            Download the CSV template
          </a>
        </div>
        {draft.format !== 'PASTE' ? (
          <label style={{ fontSize: '13px' }}>
            Choose a {format.label} file to fill the box below{' '}
            <input
              key={draft.format}
              type="file"
              accept={
                draft.format === 'CSV'
                  ? '.csv,text/csv'
                  : '.json,application/json'
              }
              onChange={(event) => void loadFile(event)}
            />
          </label>
        ) : null}
        <Field
          label={`Ads (up to ${LISTING_IMPORT_MAX_ROWS})`}
          hint={format.hint}
          error={errors['content']}
        >
          {(props) => (
            <textarea
              {...props}
              required
              rows={12}
              spellCheck={false}
              placeholder={format.placeholder}
              value={draft.content[draft.format]}
              onChange={(event) => setContent(draft.format, event.target.value)}
              style={codeInput}
            />
          )}
        </Field>
      </div>

      {submitError ? (
        <div role="alert" style={notice('error')}>
          {submitError}
        </div>
      ) : null}
      <div style={wrapRow(12)}>
        <button type="submit" disabled={saving} style={button('primary', saving)}>
          {saving ? 'Checking the ads...' : 'Create import'}
        </button>
        <span style={muted}>Nothing becomes public at this step.</span>
      </div>
    </form>
  );
}
