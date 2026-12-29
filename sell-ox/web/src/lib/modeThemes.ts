export type SellOxModeKey =
  | 'all'
  | 'real_estate'
  | 'motors'
  | 'gadgets'
  | 'appliances'
  | 'furniture'
  | 'fashion'
  | 'hobbies'
  | 'pets'
  | 'commercial'
  | 'free';

export interface SellOxModePalette {
  readonly primary: string;
  readonly cta: string;
  readonly soft: string;
  readonly badge: string;
}

export interface SellOxModeTheme {
  readonly key: SellOxModeKey;
  readonly label: string;
  readonly shortLabel: string;
  readonly description: string;
  readonly icon: string;
  readonly defaultRadiusKm: number;
  readonly light: SellOxModePalette;
  readonly dark: SellOxModePalette;
}

export const SELLOX_MODE_THEMES: readonly SellOxModeTheme[] = [
  {
    key: 'all',
    label: 'All Modes',
    shortLabel: 'All',
    description: 'Everything nearby on one map',
    icon: 'grid_view',
    defaultRadiusKm: 15,
    light: {
      primary: '#4F46E5',
      cta: '#4F46E5',
      soft: '#EEF2FF',
      badge: '#3730A3',
    },
    dark: {
      primary: '#818CF8',
      cta: '#4F46E5',
      soft: '#1E1B4B',
      badge: '#C7D2FE',
    },
  },
  {
    key: 'real_estate',
    label: 'Real Estate',
    shortLabel: 'Property',
    description: 'Plots, homes, flats & rentals',
    icon: 'home_work',
    defaultRadiusKm: 25,
    light: {
      primary: '#059669',
      cta: '#047857',
      soft: '#ECFDF5',
      badge: '#065F46',
    },
    dark: {
      primary: '#34D399',
      cta: '#047857',
      soft: '#064E3B',
      badge: '#A7F3D0',
    },
  },
  {
    key: 'motors',
    label: 'Motors',
    shortLabel: 'Motors',
    description: 'Cars, bikes, EVs & commercial',
    icon: 'directions_car',
    defaultRadiusKm: 30,
    light: {
      primary: '#DC2626',
      cta: '#DC2626',
      soft: '#FEF2F2',
      badge: '#991B1B',
    },
    dark: {
      primary: '#F87171',
      cta: '#DC2626',
      soft: '#450A0A',
      badge: '#FECACA',
    },
  },
  {
    key: 'gadgets',
    label: 'Gadgets',
    shortLabel: 'Gadgets',
    description: 'Phones, laptops, tablets & audio',
    icon: 'smartphone',
    defaultRadiusKm: 15,
    light: {
      primary: '#7C3AED',
      cta: '#7C3AED',
      soft: '#F5F3FF',
      badge: '#5B21B6',
    },
    dark: {
      primary: '#A78BFA',
      cta: '#7C3AED',
      soft: '#2E1065',
      badge: '#DDD6FE',
    },
  },
  {
    key: 'appliances',
    label: 'Appliances',
    shortLabel: 'Appliances',
    description: 'ACs, fridges, washers & kitchen',
    icon: 'kitchen',
    defaultRadiusKm: 15,
    light: {
      primary: '#0891B2',
      cta: '#0E7490',
      soft: '#ECFEFF',
      badge: '#155E75',
    },
    dark: {
      primary: '#22D3EE',
      cta: '#0E7490',
      soft: '#083344',
      badge: '#A5F3FC',
    },
  },
  {
    key: 'furniture',
    label: 'Furniture',
    shortLabel: 'Furniture',
    description: 'Sofas, beds, tables & decor',
    icon: 'chair',
    defaultRadiusKm: 15,
    light: {
      primary: '#B45309',
      cta: '#B45309',
      soft: '#FFFBEB',
      badge: '#78350F',
    },
    dark: {
      primary: '#FBBF24',
      cta: '#B45309',
      soft: '#451A03',
      badge: '#FDE68A',
    },
  },
  {
    key: 'fashion',
    label: 'Fashion',
    shortLabel: 'Fashion',
    description: 'Apparel, watches & accessories',
    icon: 'checkroom',
    defaultRadiusKm: 15,
    light: {
      primary: '#DB2777',
      cta: '#DB2777',
      soft: '#FDF2F8',
      badge: '#9D174D',
    },
    dark: {
      primary: '#F472B6',
      cta: '#DB2777',
      soft: '#500724',
      badge: '#FBCFE8',
    },
  },
  {
    key: 'hobbies',
    label: 'Hobbies',
    shortLabel: 'Hobbies',
    description: 'Gaming, music, sports & books',
    icon: 'sports_esports',
    defaultRadiusKm: 20,
    light: {
      primary: '#0D9488',
      cta: '#0F766E',
      soft: '#F0FDFA',
      badge: '#115E59',
    },
    dark: {
      primary: '#2DD4BF',
      cta: '#0F766E',
      soft: '#042F2E',
      badge: '#99F6E4',
    },
  },
  {
    key: 'pets',
    label: 'Pets',
    shortLabel: 'Pets',
    description: 'Pet supplies, adoption & care',
    icon: 'pets',
    defaultRadiusKm: 25,
    light: {
      primary: '#D97706',
      cta: '#B45309',
      soft: '#FFFBEB',
      badge: '#92400E',
    },
    dark: {
      primary: '#FBBF24',
      cta: '#B45309',
      soft: '#451A03',
      badge: '#FDE68A',
    },
  },
  {
    key: 'commercial',
    label: 'Commercial',
    shortLabel: 'Commercial',
    description: 'Machinery, office & B2B gear',
    icon: 'factory',
    defaultRadiusKm: 40,
    light: {
      primary: '#475569',
      cta: '#475569',
      soft: '#F1F5F9',
      badge: '#1E293B',
    },
    dark: {
      primary: '#94A3B8',
      cta: '#475569',
      soft: '#1E293B',
      badge: '#E2E8F0',
    },
  },
  {
    key: 'free',
    label: 'Free & Giveaway',
    shortLabel: 'Free',
    description: 'Zero-cost community giveaways',
    icon: 'card_giftcard',
    defaultRadiusKm: 10,
    light: {
      primary: '#16A34A',
      cta: '#15803D',
      soft: '#F0FDF4',
      badge: '#166534',
    },
    dark: {
      primary: '#4ADE80',
      cta: '#15803D',
      soft: '#052E16',
      badge: '#BBF7D0',
    },
  },
] as const;

export const SELLOX_MODE_THEME_MAP: Readonly<Record<SellOxModeKey, SellOxModeTheme>> =
  SELLOX_MODE_THEMES.reduce(
    (acc, theme) => {
      acc[theme.key] = theme;
      return acc;
    },
    {} as Record<SellOxModeKey, SellOxModeTheme>,
  );

export function getModeTheme(modeKey?: string | null): SellOxModeTheme {
  if (!modeKey) {
    return SELLOX_MODE_THEME_MAP.all;
  }
  const normalized = modeKey.trim().toLowerCase() as SellOxModeKey;
  return SELLOX_MODE_THEME_MAP[normalized] ?? SELLOX_MODE_THEME_MAP.all;
}

export function applyModeThemeTokens(
  modeKey: string | null | undefined,
  colorScheme: 'light' | 'dark',
): void {
  if (typeof document === 'undefined') {
    return;
  }
  const theme = getModeTheme(modeKey);
  const palette = colorScheme === 'dark' ? theme.dark : theme.light;
  const root = document.documentElement;
  root.dataset.mode = theme.key;
  root.style.setProperty('--sx-mode-primary', palette.primary);
  root.style.setProperty('--sx-mode-cta', palette.cta);
  root.style.setProperty('--sx-mode-soft', palette.soft);
  root.style.setProperty('--sx-mode-badge', palette.badge);
}
