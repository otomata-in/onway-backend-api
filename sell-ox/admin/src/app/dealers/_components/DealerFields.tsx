'use client';

import { useId, type HTMLInputTypeAttribute } from 'react';
import { KERALA_DISTRICTS, type DealerFormValues, type FormErrors } from '../_lib/dealerForm';
import type { Option } from '../_lib/members';

export function DealerFields({
  values,
  errors,
  members,
  onChange,
}: {
  readonly values: DealerFormValues;
  readonly errors: FormErrors;
  readonly members: readonly Option[];
  readonly onChange: (patch: Partial<DealerFormValues>) => void;
}) {
  const id = useId();

  const field = (
    key: Exclude<keyof DealerFormValues, 'altPhones' | 'notes' | 'assigneeId'>,
    label: string,
    options: {
      readonly type?: HTMLInputTypeAttribute;
      readonly max: number;
      readonly list?: string;
      readonly required?: boolean;
      readonly wide?: boolean;
    },
  ) => (
    <div className={options.wide ? 'dl-field dl-span' : 'dl-field'}>
      <label htmlFor={`${id}-${key}-input`}>{label}</label>
      <input
        id={`${id}-${key}-input`}
        type={options.type ?? 'text'}
        inputMode={options.type === 'url' ? 'url' : undefined}
        maxLength={options.max}
        list={options.list}
        required={options.required}
        value={values[key]}
        aria-invalid={Boolean(errors[key])}
        aria-describedby={errors[key] ? `${id}-${key}` : undefined}
        onChange={(event) => onChange({ [key]: event.target.value })}
      />
      <FieldError id={`${id}-${key}`} message={errors[key]} />
    </div>
  );

  return (
    <div className="dl-form-grid">
      {field('name', 'Dealer name', { max: 160, required: true, wide: true })}
      {field('district', 'District', { max: 80, required: true, list: `${id}-districts` })}
      <datalist id={`${id}-districts`}>
        {KERALA_DISTRICTS.map((district) => (
          <option key={district} value={district} />
        ))}
      </datalist>
      {field('locality', 'Place', { max: 120 })}
      {field('address', 'Address', { max: 400, wide: true })}
      {field('phone', 'Phone', { type: 'tel', max: 30 })}
      {field('whatsapp', 'WhatsApp', { type: 'tel', max: 30 })}
      <fieldset className="dl-fieldset dl-span">
        <legend>Other phone numbers</legend>
        {values.altPhones.map((phone, index) => (
          <div key={index} className="dl-inline">
            <input
              type="tel"
              aria-label={`Other phone ${index + 1}`}
              aria-invalid={Boolean(errors.altPhones)}
              maxLength={30}
              value={phone}
              onChange={(event) =>
                onChange({
                  altPhones: values.altPhones.map((other, at) =>
                    at === index ? event.target.value : other,
                  ),
                })
              }
            />
            <button
              type="button"
              className="dl-button dl-quiet"
              aria-label={`Remove other phone ${index + 1}`}
              onClick={() =>
                onChange({ altPhones: values.altPhones.filter((_, at) => at !== index) })
              }
            >
              Remove
            </button>
          </div>
        ))}
        <FieldError id={`${id}-altPhones`} message={errors.altPhones} />
        {values.altPhones.length < 10 ? (
          <button
            type="button"
            className="dl-button"
            onClick={() => onChange({ altPhones: [...values.altPhones, ''] })}
          >
            Add phone
          </button>
        ) : null}
      </fieldset>
      {field('email', 'Email', { type: 'email', max: 200 })}
      {field('websiteUrl', 'Website', { max: 2000 })}
      <label className="dl-field dl-span">
        <span>Assigned to</span>
        <select
          value={values.assigneeId}
          onChange={(event) => onChange({ assigneeId: event.target.value })}
        >
          <option value="">Nobody</option>
          {members.map((member) => (
            <option key={member.value} value={member.value}>
              {member.label}
            </option>
          ))}
        </select>
      </label>
      <label className="dl-field dl-span">
        <span>Notes</span>
        <textarea
          rows={4}
          maxLength={4000}
          value={values.notes}
          onChange={(event) => onChange({ notes: event.target.value })}
        />
      </label>
    </div>
  );
}

function FieldError({ id, message }: { readonly id: string; readonly message?: string }) {
  return message ? (
    <em id={id} className="dl-field-error">
      {message}
    </em>
  ) : null;
}
