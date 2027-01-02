import type { CreateDealerBody, DealerDto, UpdateDealerBody } from '@sellox/contracts';
import { formatPhone, parsePhone } from './phone';

export interface DealerFormValues {
  readonly name: string;
  readonly district: string;
  readonly locality: string;
  readonly address: string;
  readonly phone: string;
  readonly altPhones: readonly string[];
  readonly whatsapp: string;
  readonly email: string;
  readonly websiteUrl: string;
  readonly notes: string;
  /** Empty for nobody. */
  readonly assigneeId: string;
}

export const EMPTY_DEALER: DealerFormValues = {
  name: '',
  district: '',
  locality: '',
  address: '',
  phone: '',
  altPhones: [],
  whatsapp: '',
  email: '',
  websiteUrl: '',
  notes: '',
  assigneeId: '',
};

export const KERALA_DISTRICTS = [
  'Alappuzha',
  'Ernakulam',
  'Idukki',
  'Kannur',
  'Kasaragod',
  'Kollam',
  'Kottayam',
  'Kozhikode',
  'Malappuram',
  'Palakkad',
  'Pathanamthitta',
  'Thiruvananthapuram',
  'Thrissur',
  'Wayanad',
] as const;

export function dealerToForm(dealer: DealerDto): DealerFormValues {
  return {
    name: dealer.name,
    district: dealer.district,
    locality: dealer.locality ?? '',
    address: dealer.address ?? '',
    phone: dealer.phone ? formatPhone(dealer.phone) : '',
    altPhones: dealer.altPhones.map(formatPhone),
    whatsapp: dealer.whatsapp ? formatPhone(dealer.whatsapp) : '',
    email: dealer.email ?? '',
    websiteUrl: dealer.websiteUrl ?? '',
    notes: dealer.notes ?? '',
    assigneeId: dealer.assignee?.id ?? '',
  };
}

/** People write "example.com"; the API needs the full address. */
export function toWebUrl(input: string): string | null {
  const text = input.trim();
  const url = /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`;
  try {
    const parsed = new URL(url);
    return /^https?:$/.test(parsed.protocol) && parsed.hostname.includes('.') ? url : null;
  } catch {
    return null;
  }
}

export type FormErrors = Partial<Record<keyof DealerFormValues, string>>;

const BAD_PHONE = 'Check this number. Use 10 digits, or + and the country code.';

/** Every field as the API wants it, or a message per field. */
export function readDealerForm(
  values: DealerFormValues,
): { readonly body: Required<CreateDealerBody> } | { readonly errors: FormErrors } {
  const errors: Partial<Record<keyof DealerFormValues, string>> = {};
  const text = (value: string) => value.trim() || null;
  const phone = (key: 'phone' | 'whatsapp') => {
    const parsed = values[key].trim() ? parsePhone(values[key]) : null;
    if (values[key].trim() && !parsed) {
      errors[key] = BAD_PHONE;
    }
    return parsed;
  };

  const name = values.name.trim();
  const district = values.district.trim();
  if (name.length < 2) {
    errors.name = 'Enter the dealer name.';
  }
  if (district.length < 2) {
    errors.district = 'Enter the district.';
  }
  const altPhones = values.altPhones.filter((value) => value.trim()).map(parsePhone);
  if (altPhones.includes(null)) {
    errors.altPhones = BAD_PHONE;
  }
  const email = text(values.email);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Check this email address.';
  }
  const websiteUrl = text(values.websiteUrl) ? toWebUrl(values.websiteUrl) : null;
  if (text(values.websiteUrl) && !websiteUrl) {
    errors.websiteUrl = 'Check this web address.';
  }

  const body = {
    name,
    district,
    locality: text(values.locality),
    address: text(values.address),
    phone: phone('phone'),
    altPhones: [...new Set(altPhones.filter((value): value is string => value !== null))],
    whatsapp: phone('whatsapp'),
    email,
    websiteUrl,
    notes: text(values.notes),
    assigneeId: values.assigneeId || null,
  };
  return Object.keys(errors).length > 0 ? { errors } : { body };
}

/** Only what changed, so an edit never undoes what somebody else changed in another field. */
export function changedFields(
  dealer: DealerDto,
  body: Required<CreateDealerBody>,
): UpdateDealerBody | null {
  const before: Record<string, unknown> = { ...dealer, assigneeId: dealer.assignee?.id ?? null };
  const changes = Object.entries(body).filter(
    ([key, value]) => JSON.stringify(value) !== JSON.stringify(before[key]),
  );
  return changes.length > 0
    ? { ...(Object.fromEntries(changes) as Partial<CreateDealerBody>), version: dealer.version }
    : null;
}
