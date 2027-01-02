import { E164_PHONE_REGEX, type DealerDto } from '@sellox/contracts';

const INDIAN_MOBILE = /^\+91[6-9]\d{9}$/;

/** "96569 55588" for Indian mobiles; other numbers keep their country code. */
export function formatPhone(phone: string): string {
  if (INDIAN_MOBILE.test(phone)) {
    return `${phone.slice(3, 8)} ${phone.slice(8)}`;
  }
  return /^\+91\d{10}$/.test(phone) ? `0${phone.slice(3)}` : phone;
}

/** Reads a number the way people write it: 10 digits, a leading 0, an STD code or +country. */
export function parsePhone(input: string): string | null {
  const compact = input.replace(/[\s().-]/g, '').replace(/^00/, '+');
  let full = compact;
  if (/^0[1-9]\d{9}$/.test(compact)) {
    full = `+91${compact.slice(1)}`;
  } else if (/^[1-9]\d{9}$/.test(compact)) {
    full = `+91${compact}`;
  } else if (/^91[1-9]\d{9}$/.test(compact)) {
    full = `+${compact}`;
  }
  return E164_PHONE_REGEX.test(full) ? full : null;
}

/** The number to message on WhatsApp, or null when the dealer has no number that can have it. */
export function whatsappNumber(dealer: Pick<DealerDto, 'whatsapp' | 'phone'>): string | null {
  if (dealer.whatsapp) {
    return dealer.whatsapp;
  }
  return dealer.phone && INDIAN_MOBILE.test(dealer.phone) ? dealer.phone : null;
}
