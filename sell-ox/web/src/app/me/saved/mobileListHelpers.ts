import type { ModeKey } from '@sellox/contracts';

type Translate = (
  key: string,
  params?: Readonly<Record<string, string | number | boolean | null | undefined>>,
) => string;

/** App label key and icon of each mode, as `SellOxModeKey` shows them on list cards. */
export const MODE_BADGES: Readonly<
  Record<ModeKey, { readonly labelKey: string; readonly icon: string }>
> = {
  all: { labelKey: 'modeAll', icon: 'grid_view' },
  real_estate: { labelKey: 'modeRealEstate', icon: 'home_work' },
  motors: { labelKey: 'modeMotors', icon: 'directions_car' },
  gadgets: { labelKey: 'modeGadgets', icon: 'smartphone' },
  appliances: { labelKey: 'modeAppliances', icon: 'kitchen' },
  furniture: { labelKey: 'modeFurniture', icon: 'chair' },
  fashion: { labelKey: 'modeFashion', icon: 'checkroom' },
  hobbies: { labelKey: 'modeHobbies', icon: 'sports_esports' },
  pets: { labelKey: 'modePets', icon: 'pets' },
  commercial: { labelKey: 'modeCommercial', icon: 'factory' },
  free: { labelKey: 'modeFree', icon: 'card_giftcard' },
};

/** `23 Dec 2026` in IST, with Latin digits in every language. */
export function formatListDay(iso: string, locale: string, includeYear = true): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return iso;
  return new Intl.DateTimeFormat(`${locale}-IN-u-nu-latn`, {
    day: 'numeric',
    month: 'short',
    ...(includeYear ? { year: 'numeric' } : {}),
    timeZone: 'Asia/Kolkata',
  }).format(ts);
}

/** Relative for a week, then the day: the app's `IstDateFormatter.formatRelative`. */
export function formatListRelative(iso: string, locale: string, t: Translate): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return iso;
  const seconds = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (seconds < 45) return t('timeJustNow');
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return t('timeMinutesAgo', { minutes: Math.max(1, minutes) });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return t('timeHoursAgo', { hours });
  const days = Math.floor(hours / 24);
  if (days < 7) return t('timeDaysAgo', { days });
  return formatListDay(iso, locale, new Date(ts).getFullYear() !== new Date().getFullYear());
}

/** `₹45,000`, `₹12.4 L`, `₹1.35 Cr`: the app's `InrFormatter.formatCompact`. */
export function formatListPrice(amountInr: number): string {
  const trim = (value: number, digits: number) => String(Number(value.toFixed(digits)));
  if (amountInr >= 10_000_000) return `₹${trim(amountInr / 10_000_000, 2)} Cr`;
  if (amountInr >= 100_000) return `₹${trim(amountInr / 100_000, 1)} L`;
  return `₹${Math.round(amountInr).toLocaleString('en-IN')}`;
}

/** Card price: free, rent per month, or the compact amount. */
export function formatListingCardPrice(
  price: { readonly amountInr: number; readonly listingType: string },
  t: Translate,
): string {
  if (price.amountInr === 0) return t('browseListingTypeFree');
  return `${formatListPrice(price.amountInr)}${price.listingType === 'RENT' ? '/mo' : ''}`;
}
