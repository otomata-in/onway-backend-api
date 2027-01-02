'use client';

import type {
  ItemCondition,
  ListingType,
  LocalityDto,
  ModeKey,
  ModeSummaryDto,
  SortOrder,
} from '@sellox/contracts';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from 'react';
import { ConsumerApiError, apiFetch } from '@/lib/consumerApi';
import {
  getLocalizedModeLabel,
  normalizeWebLocale,
} from '@/lib/seoMetadata';
import {
  FALLBACK_PUBLIC_MODES,
  PAN_INDIA_POPULAR_CITIES,
  resolvePanIndiaCity,
} from '@/lib/webApiClient';
import { saveListingView, useListingView } from './HomeListingsBoard';
import { useWebLocale } from './LocaleProvider';
import { SxIcon } from './SxIcon';

const RECENT_SEARCHES_KEY = 'sellox_recent_searches_v1';
const MAX_RECENT_SEARCHES = 6;

const NL_EXAMPLE_CHIPS: readonly string[] = [
  '10 cent plot in Thrissur',
  'Used Creta under 10L in Bengaluru',
  'iPhone 14 Pro Mumbai',
  '2BHK flat Pune',
];

const LISTING_TYPE_OPTIONS: readonly {
  readonly value: ListingType | 'ALL';
  readonly label: string;
}[] = [
  { value: 'ALL', label: 'Type: All' },
  { value: 'SALE', label: 'For Sale' },
  { value: 'RENT', label: 'For Rent' },
  { value: 'GIVEAWAY', label: 'Free / Giveaway' },
];

const CONDITION_OPTIONS: readonly {
  readonly value: ItemCondition | 'ALL';
  readonly label: string;
}[] = [
  { value: 'ALL', label: 'Condition: All' },
  { value: 'NEW', label: 'New' },
  { value: 'LIKE_NEW', label: 'Like New' },
  { value: 'GOOD', label: 'Good' },
  { value: 'FAIR', label: 'Fair' },
];

const SORT_OPTIONS: readonly {
  readonly value: SortOrder;
  readonly label: string;
}[] = [
  { value: 'newest', label: 'Sort: Newest' },
  { value: 'nearest', label: 'Nearest to Me' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
];

const PRICE_PRESETS: readonly {
  readonly label: string;
  readonly maxPrice: number;
}[] = [
  { label: 'Under ₹50k', maxPrice: 50_000 },
  { label: 'Under ₹5L', maxPrice: 500_000 },
  { label: 'Under ₹25L', maxPrice: 2_500_000 },
  { label: 'Under ₹1Cr', maxPrice: 10_000_000 },
];

/** Sort orders in the app's sort sheet, in its order. */
const MOBILE_SORTS: readonly { readonly value: SortOrder; readonly key: string }[] = [
  { value: 'best_value', key: 'browseSortBestValue' },
  { value: 'newest', key: 'browseSortNewest' },
  { value: 'nearest', key: 'browseSortNearest' },
  { value: 'price_asc', key: 'browseSortPriceAsc' },
  { value: 'price_desc', key: 'browseSortPriceDesc' },
  { value: 'relevance', key: 'browseSortRelevance' },
];

const MOBILE_LISTING_TYPES: readonly {
  readonly value: ListingType | 'ALL';
  readonly key: string;
}[] = [
  { value: 'ALL', key: 'browseAllCategories' },
  { value: 'SALE', key: 'browseListingTypeSale' },
  { value: 'RENT', key: 'browseListingTypeRent' },
  { value: 'GIVEAWAY', key: 'browseListingTypeFree' },
];

/**
 * City filters behind the texts `searchAreaSuggestion1..5`. Text search does not
 * know the translated city names, so the chips filter by city instead. The
 * Malayalam texts list the cities in their own order.
 */
function searchAreaCities(locale: string): readonly string[] {
  return locale === 'ml'
    ? ['kochi', 'bengaluru', 'mumbai', 'hyderabad', 'delhi']
    : ['bengaluru', 'mumbai', 'delhi', 'hyderabad', 'kochi'];
}

/** Starter queries of the app's Search screen (not translated there either). */
const SEARCH_EXAMPLES: readonly string[] = [
  '2019+ Activa under 55k in Bengaluru',
  '5 cent plot under 40L in Kochi',
  '2BHK flat rent in Hyderabad',
  'iPhone 14 under 45k in Mumbai',
  'Royal Enfield Classic 350 Delhi',
];

interface SpeechRecognitionEventLike {
  readonly results?: {
    readonly [index: number]: {
      readonly [index: number]: {
        readonly transcript?: string;
      };
    };
  };
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function readRecentSearches(): string[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed
      .filter(
        (item): item is string =>
          typeof item === 'string' && item.trim().length > 0,
      )
      .slice(0, MAX_RECENT_SEARCHES);
  } catch {
    return [];
  }
}

function writeRecentSearches(items: readonly string[]): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  try {
    window.localStorage.setItem(
      RECENT_SEARCHES_KEY,
      JSON.stringify(items.slice(0, MAX_RECENT_SEARCHES)),
    );
  } catch {
    // Ignore storage quota errors
  }
}

function formatCompactInr(amount: number): string {
  if (amount >= 10_000_000) {
    const cr = amount / 10_000_000;
    return `₹${Number.isInteger(cr) ? cr : cr.toFixed(1)}Cr`;
  }
  if (amount >= 100_000) {
    const l = amount / 100_000;
    return `₹${Number.isInteger(l) ? l : l.toFixed(1)}L`;
  }
  if (amount >= 1_000) {
    const k = amount / 1_000;
    return `₹${Number.isInteger(k) ? k : k.toFixed(0)}k`;
  }
  return `₹${amount}`;
}

function formatPricePillLabel(minStr: string, maxStr: string): string {
  const minVal = Number(minStr);
  const maxVal = Number(maxStr);
  const hasMin = minStr.trim().length > 0 && Number.isFinite(minVal) && minVal > 0;
  const hasMax = maxStr.trim().length > 0 && Number.isFinite(maxVal) && maxVal > 0;
  if (hasMin && hasMax) {
    return `${formatCompactInr(minVal)}–${formatCompactInr(maxVal)}`;
  }
  if (hasMax) {
    return `Under ${formatCompactInr(maxVal)}`;
  }
  if (hasMin) {
    return `${formatCompactInr(minVal)}+`;
  }
  return 'Price: Any';
}

function MobileChip({
  selected = false,
  icon,
  onClick,
  children,
}: {
  readonly selected?: boolean;
  readonly icon?: string;
  readonly onClick: () => void;
  readonly children: ReactNode;
}) {
  return (
    <button
      type="button"
      className="sx-home-chip"
      aria-pressed={icon ? undefined : selected}
      data-selected={selected}
      onClick={onClick}
    >
      {icon ? <SxIcon name={icon} size={16} className="sx-home-chip-icon" /> : null}
      {selected ? <SxIcon name="check" size={18} strokeWidth={2.2} /> : null}
      <span>{children}</span>
    </button>
  );
}

function MobileSheet({
  title,
  onClose,
  action,
  children,
}: {
  readonly title: string;
  readonly onClose: () => void;
  readonly action?: ReactNode;
  readonly children: ReactNode;
}) {
  return (
    <div className="sx-home-mobile-only sx-home-sheet-layer" data-sheet-open="true">
      <div className="sx-home-backdrop" aria-hidden="true" onClick={onClose} />
      <div className="sx-home-sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="sx-home-sheet-head">
          <h2>{title}</h2>
          {action}
        </div>
        {children}
      </div>
    </div>
  );
}

export interface HomeSearchBarProps {
  readonly locale?: string;
  readonly activeMode?: ModeKey;
  readonly activeCity?: string;
  readonly viewMode?: 'grid' | 'map';
  readonly initialLat?: number;
  readonly initialLng?: number;
  readonly initialLocalityLabel?: string;
  readonly initialQuery?: string;
  readonly initialSort?: SortOrder;
  readonly initialMinPriceInr?: number;
  readonly initialMaxPriceInr?: number;
  readonly initialListingType?: ListingType | 'ALL';
  readonly initialCondition?: ItemCondition | 'ALL';
  readonly initialInspectedOnly?: boolean;
  readonly searchPlaceholder?: string;
  readonly submitLabel?: string;
  readonly accentColor?: string;
  readonly targetPath?: '/' | '/explore';
  readonly modes?: readonly ModeSummaryDto[];
  readonly exploreHref?: string;
  /** Number of loaded listings; leave out when they could not be loaded. */
  readonly resultCount?: number;
  /** `/?focus=search`: on mobile, show the app's Search screen. */
  readonly searchView?: boolean;
}

export function HomeSearchBar({
  locale = 'en',
  activeMode = 'all',
  activeCity = 'all',
  viewMode = 'grid',
  initialLat,
  initialLng,
  initialLocalityLabel,
  initialQuery = '',
  initialSort = 'newest',
  initialMinPriceInr,
  initialMaxPriceInr,
  initialListingType = 'ALL',
  initialCondition = 'ALL',
  initialInspectedOnly = false,
  searchPlaceholder = 'Search cars, plots, phones, furniture…',
  submitLabel = 'Search',
  accentColor = 'var(--sx-brand, #7459D9)',
  targetPath = '/',
  modes = FALLBACK_PUBLIC_MODES,
  exploreHref,
  resultCount,
  searchView = false,
}: HomeSearchBarProps) {
  const normalizedLocale = normalizeWebLocale(locale);
  const { locale: uiLocale, tArb } = useWebLocale();
  const listingView = useListingView();

  const [query, setQuery] = useState(initialQuery);
  const [mode, setMode] = useState<ModeKey>(activeMode);
  const [sort, setSort] = useState<SortOrder>(initialSort);
  const [minPrice, setMinPrice] = useState(
    initialMinPriceInr !== undefined ? String(initialMinPriceInr) : '',
  );
  const [maxPrice, setMaxPrice] = useState(
    initialMaxPriceInr !== undefined ? String(initialMaxPriceInr) : '',
  );
  const [listingType, setListingType] = useState<ListingType | 'ALL'>(
    initialListingType,
  );
  const [condition, setCondition] = useState<ItemCondition | 'ALL'>(
    initialCondition,
  );
  const [inspectedOnly, setInspectedOnly] = useState(initialInspectedOnly);

  // Popover open states (mutually exclusive)
  const [locationOpen, setLocationOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [priceOpen, setPriceOpen] = useState(false);
  const [mobileSheet, setMobileSheet] = useState<'filters' | 'sort' | null>(null);

  // Location popover search state
  const [localityQuery, setLocalityQuery] = useState('');
  const [localities, setLocalities] = useState<LocalityDto[]>([]);
  const [loadingLocalities, setLoadingLocalities] = useState(false);
  const [locatingGps, setLocatingGps] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  // Recent searches & voice state
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceLocaleOverride, setVoiceLocaleOverride] = useState<string | null>(null);
  const voiceLocale = voiceLocaleOverride ?? uiLocale;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const modeRailRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (searchView && window.matchMedia('(max-width: 900px)').matches) {
      searchInputRef.current?.focus();
    }
  }, [searchView]);

  // Bring the chosen category into view; scrollIntoView would also move the page.
  useEffect(() => {
    const rail = modeRailRef.current;
    const chip = rail?.querySelector<HTMLElement>('[data-selected="true"]');
    if (rail && chip) {
      rail.scrollLeft = chip.offsetLeft - (rail.clientWidth - chip.offsetWidth) / 2;
    }
  }, [activeMode, uiLocale]);

  const closeMobileSheet = useCallback(() => {
    // Closing without Apply drops the draft.
    setMobileSheet(null);
    setListingType(initialListingType);
    setCondition(initialCondition);
    setInspectedOnly(initialInspectedOnly);
    setMinPrice(initialMinPriceInr !== undefined ? String(initialMinPriceInr) : '');
    setMaxPrice(initialMaxPriceInr !== undefined ? String(initialMaxPriceInr) : '');
  }, [
    initialCondition,
    initialInspectedOnly,
    initialListingType,
    initialMaxPriceInr,
    initialMinPriceInr,
  ]);

  const mobileLayerOpen = mobileSheet !== null || locationOpen;
  useEffect(() => {
    if (!mobileLayerOpen || !window.matchMedia('(max-width: 900px)').matches) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeMobileSheet();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [closeMobileSheet, mobileLayerOpen]);

  useEffect(() => {
    setRecentSearches(readRecentSearches());
    setVoiceSupported(getSpeechRecognitionCtor() !== null);
  }, []);

  // Close popovers on outside click or Escape
  useEffect(() => {
    if (!locationOpen && !searchFocused && !priceOpen) {
      return;
    }
    const onMouseDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setLocationOpen(false);
        setSearchFocused(false);
        setPriceOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setLocationOpen(false);
        setSearchFocused(false);
        setPriceOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [locationOpen, searchFocused, priceOpen]);

  // Debounced locality / city / pincode search inside Location Popover, and for
  // the text typed on the mobile Search screen.
  const localityTerm = searchView && !locationOpen ? query : localityQuery;
  useEffect(() => {
    const trimmed = localityTerm.trim();
    if (trimmed.length < 2) {
      setLocalities([]);
      setLoadingLocalities(false);
      return;
    }

    let cancelled = false;
    setLoadingLocalities(true);

    const timer = setTimeout(async () => {
      try {
        let results: LocalityDto[] = [];
        try {
          const data = await apiFetch<LocalityDto[]>('/v1/localities/search', {
            method: 'GET',
            query: { q: trimmed, limit: 6 },
            auth: false,
            timeoutMs: 4000,
          });
          results = Array.isArray(data) ? data : [];
        } catch (err) {
          if (err instanceof ConsumerApiError && err.status === 404) {
            const fallbackData = await apiFetch<LocalityDto[]>(
              '/v1/localities',
              {
                method: 'GET',
                query: { q: trimmed, limit: 6 },
                auth: false,
                timeoutMs: 4000,
              },
            );
            results = Array.isArray(fallbackData) ? fallbackData : [];
          } else {
            throw err;
          }
        }
        if (!cancelled) {
          setLocalities(results.slice(0, 6));
        }
      } catch {
        if (!cancelled) {
          setLocalities([]);
        }
      } finally {
        if (!cancelled) {
          setLoadingLocalities(false);
        }
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [localityTerm]);

  const recordRecentSearch = useCallback((term: string) => {
    const cleaned = term.trim();
    if (!cleaned) {
      return;
    }
    setRecentSearches((prev) => {
      const next = [
        cleaned,
        ...prev.filter((item) => item.toLowerCase() !== cleaned.toLowerCase()),
      ].slice(0, MAX_RECENT_SEARCHES);
      writeRecentSearches(next);
      return next;
    });
  }, []);

  const removeRecentSearch = (term: string) => {
    setRecentSearches((prev) => {
      const next = prev.filter((item) => item !== term);
      writeRecentSearches(next);
      return next;
    });
  };

  const clearAllRecentSearches = () => {
    setRecentSearches([]);
    writeRecentSearches([]);
  };

  const navigateWithFilters = useCallback(
    (overrides?: {
      readonly q?: string;
      readonly mode?: ModeKey;
      readonly city?: string;
      readonly listingType?: ListingType | 'ALL';
      readonly condition?: ItemCondition | 'ALL';
      readonly inspectedOnly?: boolean;
      readonly sort?: SortOrder;
      readonly minPrice?: string;
      readonly maxPrice?: string;
      readonly lat?: number;
      readonly lng?: number;
      readonly locality?: string;
      readonly clearCity?: boolean;
      readonly clearCoords?: boolean;
    }) => {
      const nextQ = (overrides?.q !== undefined ? overrides.q : query).trim();
      const nextMode = overrides?.mode ?? mode;
      const nextListingType = overrides?.listingType ?? listingType;
      const nextCondition = overrides?.condition ?? condition;
      const nextInspectedOnly = overrides?.inspectedOnly ?? inspectedOnly;
      const nextSort = overrides?.sort ?? sort;
      const nextMinPrice = (overrides?.minPrice ?? minPrice).trim();
      const nextMaxPrice = (overrides?.maxPrice ?? maxPrice).trim();
      const nextLat = overrides?.clearCoords
        ? undefined
        : (overrides?.lat ?? initialLat);
      const nextLng = overrides?.clearCoords
        ? undefined
        : (overrides?.lng ?? initialLng);
      const nextLocality = overrides?.clearCoords
        ? undefined
        : (overrides?.locality ?? initialLocalityLabel);
      const nextCity = overrides?.clearCity
        ? 'all'
        : (overrides?.city ?? activeCity);

      if (nextQ) {
        recordRecentSearch(nextQ);
      }

      const sp = new URLSearchParams();
      if (locale && locale !== 'en') {
        sp.set('lang', locale);
      }
      if (nextMode && nextMode !== 'all') {
        sp.set('mode', nextMode);
      }
      if (nextCity && nextCity !== 'all') {
        sp.set('city', nextCity);
      }
      if (nextLat !== undefined && nextLng !== undefined) {
        sp.set('lat', Number(nextLat).toFixed(5));
        sp.set('lng', Number(nextLng).toFixed(5));
        if (nextLocality) {
          sp.set('locality', nextLocality);
        }
      }
      if (targetPath === '/' && viewMode !== 'grid') {
        sp.set('view', viewMode);
      }
      if (nextQ) {
        sp.set('q', nextQ);
      }
      if (nextListingType !== 'ALL') {
        sp.set('listingType', nextListingType);
      }
      if (nextCondition !== 'ALL') {
        sp.set('condition', nextCondition);
      }
      if (nextInspectedOnly) {
        sp.set('inspectedOnly', 'true');
      }
      // The page sorts by relevance when there is a search text and by newest
      // otherwise; a sort the visitor did not choose must not follow into a search.
      const defaultSort: SortOrder = nextQ ? 'relevance' : 'newest';
      const sortWasDefault =
        initialSort === (initialQuery.trim() ? 'relevance' : 'newest');
      if (nextSort !== defaultSort && (overrides?.sort || !sortWasDefault)) {
        sp.set('sort', nextSort);
      }
      if (nextMinPrice && Number(nextMinPrice) > 0) {
        sp.set('minPrice', String(Math.floor(Number(nextMinPrice))));
      }
      if (nextMaxPrice && Number(nextMaxPrice) > 0) {
        sp.set('maxPrice', String(Math.floor(Number(nextMaxPrice))));
      }

      const qs = sp.toString();
      const dest = qs ? `${targetPath}?${qs}` : targetPath;
      setLocationOpen(false);
      setSearchFocused(false);
      setPriceOpen(false);
      setMobileSheet(null);
      if (typeof window !== 'undefined') {
        window.location.assign(dest);
      }
    },
    [
      activeCity,
      condition,
      initialLat,
      initialLng,
      initialLocalityLabel,
      initialQuery,
      initialSort,
      inspectedOnly,
      listingType,
      locale,
      maxPrice,
      minPrice,
      mode,
      query,
      recordRecentSearch,
      sort,
      targetPath,
      viewMode,
    ],
  );

  const handleNearMeGps = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError('Geolocation is not supported in this browser.');
      return;
    }
    setLocatingGps(true);
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocatingGps(false);
        navigateWithFilters({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          locality: 'Near Me (GPS)',
          sort: 'nearest',
          clearCity: true,
        });
      },
      () => {
        setLocatingGps(false);
        setGpsError(
          'Location permission denied — pick a city or search a locality.',
        );
      },
      { enableHighAccuracy: false, timeout: 8000 },
    );
  }, [navigateWithFilters]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    navigateWithFilters();
  };

  const handleVoiceToggle = () => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      return;
    }
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const recognition = new Ctor();
    recognition.lang = `${voiceLocale}-IN`;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim() ?? '';
      if (transcript) {
        setQuery(transcript);
        navigateWithFilters({ q: transcript });
      }
    };
    recognition.onerror = () => {
      setIsListening(false);
    };
    recognition.onend = () => {
      setIsListening(false);
    };
    recognitionRef.current = recognition;
    setIsListening(true);
    try {
      recognition.start();
    } catch {
      setIsListening(false);
    }
  };

  const activePanCity = useMemo(
    () => (activeCity !== 'all' ? resolvePanIndiaCity(activeCity) : null),
    [activeCity],
  );
  const hasGpsFilter = initialLat !== undefined && initialLng !== undefined;

  const locationPillLabel = hasGpsFilter
    ? initialLocalityLabel && initialLocalityLabel !== 'Near Me (GPS)'
      ? initialLocalityLabel
      : 'Near Me'
    : activePanCity
      ? activePanCity.label
      : 'All India';

  const hasPriceFilter =
    (minPrice.trim().length > 0 && Number(minPrice) > 0) ||
    (maxPrice.trim().length > 0 && Number(maxPrice) > 0);
  const priceLabel = formatPricePillLabel(minPrice, maxPrice);

  const hasActiveFilters =
    activeMode !== 'all' ||
    activeCity !== 'all' ||
    hasGpsFilter ||
    initialQuery.trim().length > 0 ||
    listingType !== 'ALL' ||
    condition !== 'ALL' ||
    inspectedOnly ||
    hasPriceFilter ||
    sort !== 'newest';

  const computedExploreHref = useMemo(() => {
    if (exploreHref) {
      return exploreHref;
    }
    const sp = new URLSearchParams();
    if (mode !== 'all') sp.set('mode', mode);
    if (activeCity !== 'all') sp.set('city', activeCity);
    if (initialLat !== undefined && initialLng !== undefined) {
      sp.set('lat', String(initialLat));
      sp.set('lng', String(initialLng));
    }
    if (query.trim()) sp.set('q', query.trim());
    if (sort !== 'newest') sp.set('sort', sort);
    if (minPrice.trim() && Number(minPrice) > 0) sp.set('minPrice', minPrice.trim());
    if (maxPrice.trim() && Number(maxPrice) > 0) sp.set('maxPrice', maxPrice.trim());
    const qs = sp.toString();
    return qs ? `/explore?${qs}` : '/explore';
  }, [
    activeCity,
    exploreHref,
    initialLat,
    initialLng,
    maxPrice,
    minPrice,
    mode,
    query,
    sort,
  ]);

  const selectPillStyle = (active: boolean): CSSProperties => ({
    height: '34px',
    padding: '0 12px',
    borderRadius: '999px',
    border: `1px solid ${active ? 'var(--sx-brand, #7459D9)' : 'var(--sx-border, #CBD5E1)'}`,
    backgroundColor: active
      ? 'var(--sx-brand-soft, #EDE7FF)'
      : 'var(--sx-surface, #FFFFFF)',
    color: active ? 'var(--sx-brand, #7459D9)' : 'var(--sx-ink, #0F172A)',
    fontSize: '12.5px',
    fontWeight: 600,
    cursor: 'pointer',
    flexShrink: 0,
    outline: 'none',
  });

  const actionPillStyle = (
    active: boolean,
    variant: 'brand' | 'success' | 'neutral' = 'brand',
  ): CSSProperties => {
    const activeBg =
      variant === 'success'
        ? 'var(--sx-success, #059669)'
        : variant === 'brand'
          ? 'var(--sx-brand-soft, #EDE7FF)'
          : 'var(--sx-surface-elevated, #F1F5F9)';
    const activeColor =
      variant === 'success'
        ? '#FFFFFF'
        : variant === 'brand'
          ? 'var(--sx-brand, #7459D9)'
          : 'var(--sx-ink, #0F172A)';
    const activeBorder =
      variant === 'success'
        ? 'var(--sx-success, #059669)'
        : variant === 'brand'
          ? 'var(--sx-brand, #7459D9)'
          : 'var(--sx-border, #CBD5E1)';

    return {
      display: 'inline-flex',
      alignItems: 'center',
      gap: '5px',
      height: '34px',
      padding: '0 12px',
      borderRadius: '999px',
      border: `1px solid ${active ? activeBorder : 'var(--sx-border, #CBD5E1)'}`,
      backgroundColor: active ? activeBg : 'var(--sx-surface, #FFFFFF)',
      color: active ? activeColor : 'var(--sx-ink, #0F172A)',
      fontSize: '12.5px',
      fontWeight: 600,
      cursor: 'pointer',
      whiteSpace: 'nowrap',
      flexShrink: 0,
      textDecoration: 'none',
    };
  };

  const mobileAreaLabel = hasGpsFilter
    ? locationPillLabel
    : (activePanCity?.label ?? null);
  const appliedMin = initialMinPriceInr ?? 0;
  const appliedMax = initialMaxPriceInr ?? 0;
  const appliedFilterCount =
    (initialListingType !== 'ALL' ? 1 : 0) +
    (initialCondition !== 'ALL' ? 1 : 0) +
    (initialInspectedOnly ? 1 : 0) +
    (appliedMin > 0 || appliedMax > 0 ? 1 : 0);
  const sortKey =
    MOBILE_SORTS.find((option) => option.value === sort)?.key ?? 'browseSortMostSaved';
  const clearHref = locale !== 'en' ? `/?lang=${locale}` : '/';
  const inr = (amount: number) => `₹${amount.toLocaleString('en-IN')}`;

  const activeChips: readonly {
    readonly label: string;
    readonly remove: Parameters<typeof navigateWithFilters>[0];
  }[] = [
    ...(initialQuery.trim()
      ? [{ label: `"${initialQuery.trim()}"`, remove: { q: '' } }]
      : []),
    ...(initialListingType !== 'ALL'
      ? [
          {
            label: tArb(
              MOBILE_LISTING_TYPES.find((o) => o.value === initialListingType)?.key ??
                'browseListingType',
            ),
            remove: { listingType: 'ALL' as const },
          },
        ]
      : []),
    ...(initialCondition !== 'ALL'
      ? [
          {
            label: initialCondition.replace('_', ' '),
            remove: { condition: 'ALL' as const },
          },
        ]
      : []),
    ...(appliedMin > 0 || appliedMax > 0
      ? [
          {
            label:
              appliedMin > 0 && appliedMax > 0
                ? `${inr(appliedMin)} – ${inr(appliedMax)}`
                : appliedMax > 0
                  ? `≤ ${inr(appliedMax)}`
                  : `≥ ${inr(appliedMin)}`,
            remove: { minPrice: '', maxPrice: '' },
          },
        ]
      : []),
    ...(initialInspectedOnly
      ? [{ label: tArb('listingInspectedBadge'), remove: { inspectedOnly: false } }]
      : []),
  ];

  const openLocation = () => {
    closeMobileSheet();
    setLocationOpen(true);
  };

  const selectableModes = modes.filter((m) => m.key !== 'all');

  return (
    <div
      ref={containerRef}
      className="sx-home-search"
      data-search-view={searchView}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        width: '100%',
      }}
    >
      {/* ROW 1: Unified Search & Location Capsule */}
      <div style={{ position: 'relative', width: '100%' }}>
        <form
          action={targetPath}
          method="get"
          role="search"
          className="sx-home-search-form"
          aria-label="Search Marketplace Listings"
          onSubmit={handleSubmit}
          style={{
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'nowrap',
            width: '100%',
            backgroundColor: 'var(--sx-surface, #FFFFFF)',
            border: '1px solid var(--sx-border, #CBD5E1)',
            borderRadius: '14px',
            boxShadow: 'var(--sx-shadow-sm, 0 1px 2px rgba(15, 23, 42, 0.06))',
            padding: '4px',
            gap: '4px',
          }}
        >
          {locale !== 'en' ? (
            <input type="hidden" name="lang" value={locale} />
          ) : null}
          {mode !== 'all' ? (
            <input type="hidden" name="mode" value={mode} />
          ) : null}
          {activeCity !== 'all' ? (
            <input type="hidden" name="city" value={activeCity} />
          ) : null}
          {viewMode !== 'grid' ? (
            <input type="hidden" name="view" value={viewMode} />
          ) : null}
          {listingType !== 'ALL' ? (
            <input type="hidden" name="listingType" value={listingType} />
          ) : null}
          {condition !== 'ALL' ? (
            <input type="hidden" name="condition" value={condition} />
          ) : null}
          {inspectedOnly ? (
            <input type="hidden" name="inspectedOnly" value="true" />
          ) : null}
          {sort !== 'newest' ? (
            <input type="hidden" name="sort" value={sort} />
          ) : null}
          {minPrice.trim() ? (
            <input type="hidden" name="minPrice" value={minPrice.trim()} />
          ) : null}
          {maxPrice.trim() ? (
            <input type="hidden" name="maxPrice" value={maxPrice.trim()} />
          ) : null}

          {/* Location Dropdown Trigger Pill */}
          <button
            type="button"
            className="sx-desktop-only"
            aria-label={`Location: ${locationPillLabel}. Change location`}
            aria-expanded={locationOpen}
            aria-haspopup="dialog"
            onClick={() => {
              setLocationOpen((prev) => !prev);
              setSearchFocused(false);
              setPriceOpen(false);
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              height: '38px',
              padding: '0 12px',
              borderRadius: '10px',
              border: 'none',
              borderRight: '1px solid var(--sx-border-subtle, #E2E8F0)',
              backgroundColor:
                locationOpen || hasGpsFilter || activeCity !== 'all'
                  ? 'var(--sx-surface-elevated, #F1F5F9)'
                  : 'transparent',
              color: hasGpsFilter
                ? 'var(--sx-success, #059669)'
                : 'var(--sx-ink, #0F172A)',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              flexShrink: 0,
              maxWidth: '165px',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            <span aria-hidden="true">📍</span>
            <span
              style={{
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {locationPillLabel}
            </span>
            <span
              aria-hidden="true"
              style={{
                fontSize: '10px',
                color: 'var(--sx-ink-muted, #64748B)',
                marginLeft: '1px',
              }}
            >
              ▾
            </span>
          </button>

          {/* Search Input */}
          <label
            htmlFor="marketplace-q"
            style={{
              position: 'absolute',
              width: '1px',
              height: '1px',
              overflow: 'hidden',
              clip: 'rect(0 0 0 0)',
            }}
          >
            {searchPlaceholder}
          </label>
          <span
            aria-hidden="true"
            className="sx-desktop-only"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              paddingLeft: '6px',
              color: 'var(--sx-ink-muted, #64748B)',
              flexShrink: 0,
            }}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
          </span>
          <input
            id="marketplace-q"
            ref={searchInputRef}
            className="sx-home-search-input"
            name="q"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            value={query}
            onFocus={() => {
              setSearchFocused(true);
              setLocationOpen(false);
              setPriceOpen(false);
            }}
            onChange={(event) => {
              setQuery(event.target.value);
              setSearchFocused(true);
            }}
            placeholder={searchView ? tArb('searchHint') : searchPlaceholder}
            style={{
              flex: '1 1 120px',
              minWidth: 0,
              height: '38px',
              padding: '0 8px',
              border: 'none',
              outline: 'none',
              fontSize: '14px',
              color: 'var(--sx-ink, #0F172A)',
              backgroundColor: 'transparent',
            }}
          />

          {/* Voice Mic Button (only when SpeechRecognition supported) */}
          {voiceSupported ? (
            <button
              type="button"
              className="sx-desktop-only"
              onClick={handleVoiceToggle}
              aria-label={isListening ? 'Stop voice search' : 'Voice search'}
              title={isListening ? 'Listening… click to stop' : 'Voice search'}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '34px',
                height: '34px',
                borderRadius: '9px',
                border: 'none',
                backgroundColor: isListening
                  ? 'var(--sx-danger-soft, #FEF2F2)'
                  : 'transparent',
                color: isListening
                  ? 'var(--sx-danger, #DC2626)'
                  : 'var(--sx-ink-muted, #64748B)',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" x2="12" y1="19" y2="22" />
              </svg>
            </button>
          ) : null}

          {/* Primary Search CTA */}
          <button
            type="submit"
            className="sx-desktop-only"
            style={{
              height: '38px',
              padding: '0 16px',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: accentColor,
              color: '#FFFFFF',
              fontSize: '13.5px',
              fontWeight: 700,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              flexShrink: 0,
            }}
          >
            {submitLabel}
          </button>
          {query ? (
            <button
              type="button"
              className="sx-home-mobile-only sx-home-search-suffix"
              aria-label={tArb('actionClear')}
              onClick={() => {
                setQuery('');
                searchInputRef.current?.focus();
              }}
            >
              <SxIcon name="close" size={20} />
            </button>
          ) : (
            <button
              type="submit"
              className="sx-home-mobile-only sx-home-search-suffix"
              aria-label={tArb('searchActionLabel')}
            >
              <SxIcon name="search" size={20} />
            </button>
          )}
        </form>

        {searchView ? (
          <div className="sx-home-mobile-only sx-home-search-screen">
            {voiceSupported ? (
              <div className="sx-home-search-tools">
                <button
                  type="button"
                  className="sx-home-voice"
                  data-listening={isListening}
                  aria-pressed={isListening}
                  aria-label={
                    isListening
                      ? tArb('searchVoiceListening')
                      : tArb('searchVoiceSearchTitle', { localeTag: `${voiceLocale}-IN` })
                  }
                  onClick={handleVoiceToggle}
                >
                  <SxIcon name="mic" size={20} />
                  <span>{voiceLocale.toUpperCase()}</span>
                </button>
                <button
                  type="button"
                  className="sx-home-icon-btn"
                  aria-label={tArb('searchVoiceSwitchLanguage')}
                  onClick={() =>
                    setVoiceLocaleOverride(
                      voiceLocale === 'en' ? (uiLocale === 'en' ? 'ml' : uiLocale) : 'en',
                    )
                  }
                >
                  <SxIcon name="translate" size={18} />
                </button>
              </div>
            ) : null}

            <div className="sx-home-search-body">
              {loadingLocalities ? <div className="sx-home-progress" /> : null}
              {localities.length > 0 ? (
                <ul className="sx-home-search-list">
                  {localities.map((loc) => (
                    <li key={loc.id}>
                      <button
                        type="button"
                        className="sx-home-search-row"
                        onClick={() =>
                          navigateWithFilters({
                            q: '',
                            lat: loc.center.lat,
                            lng: loc.center.lng,
                            locality: `${loc.name}, ${loc.district}`,
                            sort: 'nearest',
                            clearCity: true,
                          })
                        }
                      >
                        <SxIcon name="location_on" size={22} color="var(--sx-mode-primary)" />
                        <span className="sx-home-search-place">
                          <span>{loc.name}</span>
                          <small>
                            {typeof loc.activeListingsCount === 'number'
                              ? `${loc.district} · ${loc.activeListingsCount}`
                              : loc.district}
                          </small>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}

              {recentSearches.length > 0 ? (
                <section>
                  <div className="sx-home-search-heading">
                    <h2>{tArb('searchRecentSearches')}</h2>
                    <button
                      type="button"
                      className="sx-home-text-btn"
                      onClick={clearAllRecentSearches}
                    >
                      {tArb('searchClearAll')}
                    </button>
                  </div>
                  <ul className="sx-home-search-list">
                    {recentSearches.map((term) => (
                      <li key={term}>
                        <button
                          type="button"
                          className="sx-home-search-row"
                          onClick={() => {
                            setQuery(term);
                            navigateWithFilters({ q: term });
                          }}
                        >
                          <SxIcon
                            name="history"
                            size={22}
                            color="var(--sx-ink-secondary)"
                          />
                          <span>{term}</span>
                        </button>
                        <button
                          type="button"
                          className="sx-home-icon-btn"
                          aria-label={`${tArb('actionClear')}: ${term}`}
                          onClick={() => removeRecentSearch(term)}
                        >
                          <SxIcon name="close" size={18} />
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}

              <section>
                <h2>{tArb('searchNearbyLocalities')}</h2>
                <div className="sx-home-chip-wrap">
                  {searchAreaCities(uiLocale).map((city, index) => (
                    <MobileChip
                      key={city}
                      icon="near_me"
                      onClick={() =>
                        navigateWithFilters({ q: '', city, clearCoords: true })
                      }
                    >
                      {tArb(`searchAreaSuggestion${index + 1}`)}
                    </MobileChip>
                  ))}
                </div>
              </section>

              <section>
                <h2>{tArb('searchTryExamples')}</h2>
                <div className="sx-home-chip-wrap">
                  {SEARCH_EXAMPLES.map((example) => (
                    <MobileChip
                      key={example}
                      icon="auto_awesome"
                      onClick={() => {
                        setQuery(example);
                        navigateWithFilters({ q: example });
                      }}
                    >
                      {example}
                    </MobileChip>
                  ))}
                </div>
              </section>
            </div>
          </div>
        ) : null}

        {locationOpen ? (
          <div
            className="sx-home-mobile-only sx-home-backdrop"
            data-sheet-open="true"
            aria-hidden="true"
            onClick={() => setLocationOpen(false)}
          />
        ) : null}

        {/* Location Popover (kept in DOM with hidden + display:none for 0px footprint & SEO/SSR accessibility) */}
        <div
          role="dialog"
          aria-label="Kerala and South India Locality Selector"
          hidden={!locationOpen}
          className="sx-home-location"
          style={{
            display: locationOpen ? 'flex' : 'none',
            flexDirection: 'column',
            gap: '10px',
            position: 'absolute',
            top: 'calc(100% + 8px)',
            left: 0,
            width: 'min(340px, 100%)',
            zIndex: 60,
            backgroundColor: 'var(--sx-surface, #FFFFFF)',
            border: '1px solid var(--sx-border, #CBD5E1)',
            borderRadius: '14px',
            boxShadow:
              'var(--sx-shadow-lg, 0 16px 40px rgba(15, 23, 42, 0.14))',
            padding: '12px',
          }}
        >
          <div className="sx-home-mobile-only sx-home-sheet-head">
            <h2>{tArb('browseDistanceAndArea')}</h2>
            <button
              type="button"
              className="sx-home-icon-btn"
              aria-label={tArb('actionClose')}
              onClick={() => setLocationOpen(false)}
            >
              <SxIcon name="close" size={22} />
            </button>
          </div>

          {/* Quick Actions: Near Me GPS + All India */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '8px',
            }}
          >
            <button
              type="button"
              onClick={handleNearMeGps}
              disabled={locatingGps}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '5px',
                padding: '9px 10px',
                borderRadius: '10px',
                border: `1px solid ${
                  hasGpsFilter
                    ? 'var(--sx-success, #059669)'
                    : 'var(--sx-brand-border, #C4B5FD)'
                }`,
                backgroundColor: hasGpsFilter
                  ? 'rgba(5, 150, 105, 0.14)'
                  : 'var(--sx-brand-soft, #EDE7FF)',
                color: hasGpsFilter
                  ? 'var(--sx-success, #059669)'
                  : 'var(--sx-brand, #7459D9)',
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: locatingGps ? 'wait' : 'pointer',
              }}
            >
              {locatingGps ? '📍 Locating…' : '📍 Near Me (GPS)'}
            </button>
            <button
              type="button"
              className="sx-home-all-india"
              data-selected={activeCity === 'all' && !hasGpsFilter}
              onClick={() =>
                navigateWithFilters({
                  clearCity: true,
                  clearCoords: true,
                })
              }
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '5px',
                padding: '9px 10px',
                borderRadius: '10px',
                border: `1px solid ${
                  activeCity === 'all' && !hasGpsFilter
                    ? 'var(--sx-brand, #7459D9)'
                    : 'var(--sx-border, #CBD5E1)'
                }`,
                backgroundColor:
                  activeCity === 'all' && !hasGpsFilter
                    ? 'var(--sx-brand, #7459D9)'
                    : 'var(--sx-surface-elevated, #F1F5F9)',
                color:
                  activeCity === 'all' && !hasGpsFilter
                    ? '#FFFFFF'
                    : 'var(--sx-ink, #0F172A)',
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              🇮🇳 All India
            </button>
          </div>

          {gpsError ? (
            <div
              role="status"
              style={{
                fontSize: '12px',
                fontWeight: 600,
                color: 'var(--sx-warning, #D97706)',
              }}
            >
              {gpsError}
            </div>
          ) : null}

          {/* Live Locality / City / Pincode Search */}
          <div>
            <input
              type="search"
              value={localityQuery}
              onChange={(e) => setLocalityQuery(e.target.value)}
              placeholder="Search city, locality, or pincode…"
              aria-label="Search locality, city, or pincode"
              style={{
                width: '100%',
                padding: '8px 10px',
                borderRadius: '9px',
                border: '1px solid var(--sx-border, #CBD5E1)',
                backgroundColor: 'var(--sx-surface-subtle, #F8FAFC)',
                color: 'var(--sx-ink, #0F172A)',
                fontSize: '13px',
                outline: 'none',
              }}
            />
            {localityQuery.trim().length >= 2 ? (
              <div
                style={{
                  marginTop: '6px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '2px',
                  maxHeight: '180px',
                  overflowY: 'auto',
                }}
              >
                {loadingLocalities ? (
                  <div
                    style={{
                      fontSize: '12px',
                      color: 'var(--sx-ink-muted, #64748B)',
                      padding: '6px 4px',
                    }}
                  >
                    Searching localities…
                  </div>
                ) : localities.length === 0 ? (
                  <div
                    style={{
                      fontSize: '12px',
                      color: 'var(--sx-ink-muted, #64748B)',
                      padding: '6px 4px',
                    }}
                  >
                    No matching localities found.
                  </div>
                ) : (
                  localities.map((loc) => (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => {
                        const label = `${loc.name}, ${loc.district}`;
                        navigateWithFilters({
                          lat: loc.center.lat,
                          lng: loc.center.lng,
                          locality: label,
                          sort: 'nearest',
                          clearCity: true,
                        });
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px',
                        width: '100%',
                        textAlign: 'left',
                        padding: '7px 8px',
                        borderRadius: '8px',
                        border: 'none',
                        backgroundColor: 'transparent',
                        color: 'var(--sx-ink, #0F172A)',
                        fontSize: '12.5px',
                        cursor: 'pointer',
                      }}
                    >
                      <span>
                        <strong>{loc.name}</strong>{' '}
                        <span style={{ color: 'var(--sx-ink-muted, #64748B)' }}>
                          · {loc.district}
                        </span>
                      </span>
                      {typeof loc.activeListingsCount === 'number' ? (
                        <span
                          style={{
                            fontSize: '11px',
                            color: 'var(--sx-ink-muted, #64748B)',
                            fontVariantNumeric: 'tabular-nums',
                          }}
                        >
                          {loc.activeListingsCount}
                        </span>
                      ) : null}
                    </button>
                  ))
                )}
              </div>
            ) : null}
          </div>

          {/* Popular Cities Compact 2-Column Grid */}
          <div>
            <div
              style={{
                fontSize: '11px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                color: 'var(--sx-ink-muted, #64748B)',
                marginBottom: '6px',
              }}
            >
              Popular Cities
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: '5px',
              }}
            >
              {PAN_INDIA_POPULAR_CITIES.map((cityPreset) => {
                const isSelected = activeCity === cityPreset.key && !hasGpsFilter;
                return (
                  <button
                    key={cityPreset.key}
                    type="button"
                    onClick={() =>
                      navigateWithFilters({
                        city: cityPreset.key,
                        clearCoords: true,
                      })
                    }
                    style={{
                      textAlign: 'left',
                      padding: '7px 9px',
                      borderRadius: '8px',
                      border: `1px solid ${
                        isSelected
                          ? 'var(--sx-brand, #7459D9)'
                          : 'var(--sx-border-subtle, #E2E8F0)'
                      }`,
                      backgroundColor: isSelected
                        ? 'var(--sx-brand-soft, #EDE7FF)'
                        : 'var(--sx-surface-subtle, #F8FAFC)',
                      color: isSelected
                        ? 'var(--sx-brand, #7459D9)'
                        : 'var(--sx-ink, #0F172A)',
                      fontSize: '12.5px',
                      fontWeight: isSelected ? 700 : 600,
                      cursor: 'pointer',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {cityPreset.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Search Focus Dropdown: Recent Searches + NL Example Queries ONLY when focused */}
        {searchFocused ? (
          <div
            role="listbox"
            className="sx-desktop-only"
            aria-label="Search suggestions"
            style={{
              position: 'absolute',
              top: 'calc(100% + 8px)',
              left: 0,
              right: 0,
              zIndex: 58,
              backgroundColor: 'var(--sx-surface, #FFFFFF)',
              border: '1px solid var(--sx-border, #CBD5E1)',
              borderRadius: '14px',
              boxShadow:
                'var(--sx-shadow-lg, 0 16px 40px rgba(15, 23, 42, 0.14))',
              padding: '12px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            {recentSearches.length > 0 ? (
              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '6px',
                  }}
                >
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      color: 'var(--sx-ink-muted, #64748B)',
                    }}
                  >
                    Recent Searches
                  </span>
                  <button
                    type="button"
                    onClick={clearAllRecentSearches}
                    style={{
                      border: 'none',
                      backgroundColor: 'transparent',
                      color: 'var(--sx-brand, #7459D9)',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      padding: '2px 4px',
                    }}
                  >
                    Clear all
                  </button>
                </div>
                <div
                  style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}
                >
                  {recentSearches.map((term) => (
                    <div
                      key={term}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '6px',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setQuery(term);
                          navigateWithFilters({ q: term });
                        }}
                        style={{
                          flex: 1,
                          textAlign: 'left',
                          padding: '6px 8px',
                          borderRadius: '8px',
                          border: 'none',
                          backgroundColor: 'transparent',
                          color: 'var(--sx-ink, #0F172A)',
                          fontSize: '13px',
                          cursor: 'pointer',
                        }}
                      >
                        🕒 {term}
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove recent search ${term}`}
                        onClick={() => removeRecentSearch(term)}
                        style={{
                          border: 'none',
                          backgroundColor: 'transparent',
                          color: 'var(--sx-ink-muted, #64748B)',
                          fontSize: '15px',
                          cursor: 'pointer',
                          padding: '2px 6px',
                        }}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <div>
              <div
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                  color: 'var(--sx-ink-muted, #64748B)',
                  marginBottom: '6px',
                }}
              >
                Try Natural Language Search
              </div>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '6px',
                }}
              >
                {NL_EXAMPLE_CHIPS.map((example) => (
                  <button
                    key={example}
                    type="button"
                    onClick={() => {
                      setQuery(example);
                      navigateWithFilters({ q: example });
                    }}
                    style={{
                      padding: '5px 10px',
                      borderRadius: '999px',
                      border: '1px solid var(--sx-border-subtle, #E2E8F0)',
                      backgroundColor: 'var(--sx-surface-elevated, #F1F5F9)',
                      color: 'var(--sx-ink-secondary, #334155)',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {example}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* Mobile rails, sheets and result line (app Browse screen) */}
      {searchView ? null : (
        <div className="sx-home-mobile-only sx-home-rails">
          <div className="sx-home-rail" ref={modeRailRef}>
            <MobileChip
              selected={activeMode === 'all'}
              onClick={() => navigateWithFilters({ mode: 'all' })}
            >
              {tArb('browseAllCategories')}
            </MobileChip>
            {selectableModes.map((m) => (
              <MobileChip
                key={m.key}
                selected={activeMode === m.key}
                onClick={() =>
                  navigateWithFilters({ mode: activeMode === m.key ? 'all' : m.key })
                }
              >
                {getLocalizedModeLabel(m.key, uiLocale)}
              </MobileChip>
            ))}
          </div>
          <div className="sx-home-rail">
            <MobileChip icon="tune" onClick={() => setMobileSheet('filters')}>
              {appliedFilterCount > 0
                ? `${tArb('browseFilters')} (${appliedFilterCount})`
                : tArb('browseFilters')}
            </MobileChip>
            <MobileChip icon="radar" onClick={openLocation}>
              {mobileAreaLabel ?? tArb('browseDistance')}
            </MobileChip>
            <MobileChip icon="sort" onClick={() => setMobileSheet('sort')}>
              {tArb(sortKey)}
            </MobileChip>
            <a href={computedExploreHref} className="sx-home-chip">
              <SxIcon name="map" size={16} className="sx-home-chip-icon" />
              <span>{tArb('browseMapView')}</span>
            </a>
            <button
              type="button"
              className="sx-home-icon-btn"
              aria-label={tArb(
                listingView === 'list' ? 'browseGridTooltip' : 'browseListTooltip',
              )}
              onClick={() => saveListingView(listingView === 'list' ? 'grid' : 'list')}
            >
              <SxIcon name={listingView === 'list' ? 'grid_view' : 'list'} size={22} />
            </button>
          </div>
          {resultCount !== undefined || activeChips.length > 0 ? (
            <div className="sx-home-results">
              {resultCount !== undefined ? (
                <span className="sx-tabular">
                  {tArb('browseResultsCount', { count: resultCount })}
                </span>
              ) : null}
              {activeChips.length > 0 ? (
                <div className="sx-home-rail">
                  {activeChips.map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      className="sx-home-chip"
                      onClick={() => navigateWithFilters(chip.remove)}
                    >
                      <span>{chip.label}</span>
                      <SxIcon name="close" size={16} />
                    </button>
                  ))}
                  <a href={clearHref} className="sx-home-text-btn">
                    {tArb('browseResetAll')}
                  </a>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      )}

      {mobileSheet === 'sort' ? (
        <MobileSheet title={tArb('browseSort')} onClose={closeMobileSheet}>
          <div role="radiogroup" aria-label={tArb('browseSort')} className="sx-home-sort">
            {MOBILE_SORTS.map((option) => (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={sort === option.value}
                onClick={() => {
                  setSort(option.value);
                  navigateWithFilters({ sort: option.value });
                }}
              >
                <span className="sx-home-radio" aria-hidden="true" />
                {tArb(option.key)}
              </button>
            ))}
          </div>
        </MobileSheet>
      ) : null}

      {mobileSheet === 'filters' ? (
        <MobileSheet
          title={tArb('browseFilters')}
          onClose={closeMobileSheet}
          action={
            <button
              type="button"
              className="sx-home-text-btn"
              onClick={() =>
                navigateWithFilters({
                  listingType: 'ALL',
                  condition: 'ALL',
                  inspectedOnly: false,
                  minPrice: '',
                  maxPrice: '',
                })
              }
            >
              {tArb('browseReset')}
            </button>
          }
        >
          <div className="sx-home-sheet-body">
            <button type="button" className="sx-home-area-row" onClick={openLocation}>
              <SxIcon name="radar" size={24} />
              <span>
                {tArb('browseDistanceAndArea')}
                <small>{mobileAreaLabel ?? tArb('browseOffAnyArea')}</small>
              </span>
              <SxIcon name="chevron_right" size={22} />
            </button>

            <h3>{tArb('browseListingType')}</h3>
            <div className="sx-home-chip-wrap">
              {MOBILE_LISTING_TYPES.map((option) => (
                <MobileChip
                  key={option.value}
                  selected={listingType === option.value}
                  onClick={() => setListingType(option.value)}
                >
                  {tArb(option.key)}
                </MobileChip>
              ))}
            </div>

            <h3>{tArb('browseCondition')}</h3>
            <div className="sx-home-chip-wrap">
              {CONDITION_OPTIONS.filter((option) => option.value !== 'ALL').map((option) => (
                <MobileChip
                  key={option.value}
                  selected={condition === option.value}
                  onClick={() =>
                    setCondition(condition === option.value ? 'ALL' : option.value)
                  }
                >
                  {option.value.replace('_', ' ')}
                </MobileChip>
              ))}
              <MobileChip
                selected={inspectedOnly}
                onClick={() => setInspectedOnly(!inspectedOnly)}
              >
                {tArb('listingInspectedBadge')}
              </MobileChip>
            </div>

            <h3>{tArb('compareRowPrice')}</h3>
            <div className="sx-home-chip-wrap">
              {PRICE_PRESETS.map((preset) => {
                const isSelected =
                  !minPrice.trim() && Number(maxPrice) === preset.maxPrice;
                return (
                  <MobileChip
                    key={preset.label}
                    selected={isSelected}
                    onClick={() => {
                      setMinPrice('');
                      setMaxPrice(isSelected ? '' : String(preset.maxPrice));
                    }}
                  >
                    ≤ {formatCompactInr(preset.maxPrice)}
                  </MobileChip>
                );
              })}
            </div>
            <div className="sx-home-price-range">
              <input
                type="number"
                inputMode="numeric"
                min={0}
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder="≥ ₹"
                aria-label="Minimum Price in INR"
              />
              <span aria-hidden="true">–</span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="≤ ₹"
                aria-label="Maximum Price in INR"
              />
            </div>

            {activeMode === 'all' ? (
              <>
                <h3>{tArb('browseByCategory')}</h3>
                <div className="sx-home-chip-wrap">
                  {selectableModes.map((m) => (
                    <MobileChip
                      key={m.key}
                      onClick={() => navigateWithFilters({ mode: m.key })}
                    >
                      {getLocalizedModeLabel(m.key, uiLocale)}
                    </MobileChip>
                  ))}
                </div>
              </>
            ) : null}
          </div>
          <div className="sx-home-sheet-foot">
            <button
              type="button"
              className="sx-home-btn"
              onClick={() => navigateWithFilters()}
            >
              {tArb('browseApplyFilters')}
            </button>
          </div>
        </MobileSheet>
      ) : null}

      {/* ROW 2: Single-Line Compact Dropdown Filter Strip */}
      <div className="sx-desktop-only" style={{ position: 'relative', width: '100%' }}>
        <div
          aria-label="Marketplace Filters"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            overflowX: 'auto',
            scrollbarWidth: 'none',
            paddingBottom: '2px',
          }}
        >
          {/* Category Dropdown (All Categories + 10 Modes) */}
          <select
            aria-label="Marketplace 11-Mode Switcher"
            value={mode}
            onChange={(e) => {
              const nextMode = e.target.value as ModeKey;
              setMode(nextMode);
              navigateWithFilters({ mode: nextMode });
            }}
            style={selectPillStyle(mode !== 'all')}
          >
            <option value="all">All Categories</option>
            {modes
              .filter((m) => m.key !== 'all')
              .map((m) => (
                <option key={m.key} value={m.key}>
                  {getLocalizedModeLabel(m.key, normalizedLocale)}
                </option>
              ))}
          </select>

          {/* Type Dropdown */}
          <select
            aria-label="Listing Type"
            value={listingType}
            onChange={(e) => {
              const nextType = e.target.value as ListingType | 'ALL';
              setListingType(nextType);
              navigateWithFilters({ listingType: nextType });
            }}
            style={selectPillStyle(listingType !== 'ALL')}
          >
            {LISTING_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          {/* Condition Dropdown */}
          <select
            aria-label="Item Condition"
            value={condition}
            onChange={(e) => {
              const nextCond = e.target.value as ItemCondition | 'ALL';
              setCondition(nextCond);
              navigateWithFilters({ condition: nextCond });
            }}
            style={selectPillStyle(condition !== 'ALL')}
          >
            {CONDITION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          {/* Price Popover Pill */}
          <button
            type="button"
            aria-expanded={priceOpen}
            aria-haspopup="dialog"
            onClick={() => {
              setPriceOpen((prev) => !prev);
              setLocationOpen(false);
              setSearchFocused(false);
            }}
            style={actionPillStyle(hasPriceFilter || priceOpen, 'brand')}
          >
            <span>{priceLabel}</span>
            <span aria-hidden="true" style={{ fontSize: '10px' }}>
              ▾
            </span>
          </button>

          {/* Sort Dropdown */}
          <select
            aria-label="Sort Listings"
            value={sort}
            onChange={(e) => {
              const nextSort = e.target.value as SortOrder;
              setSort(nextSort);
              navigateWithFilters({ sort: nextSort });
            }}
            style={selectPillStyle(sort !== 'newest')}
          >
            {sort === 'relevance' ? (
              <option value="relevance">Sort: Relevance</option>
            ) : null}
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          {/* Inspected Toggle Pill */}
          <button
            type="button"
            aria-pressed={inspectedOnly}
            onClick={() => {
              const next = !inspectedOnly;
              setInspectedOnly(next);
              navigateWithFilters({ inspectedOnly: next });
            }}
            style={actionPillStyle(inspectedOnly, 'success')}
          >
            ✓ Inspected
          </button>

          {/* Map View Link Pill */}
          <a
            href={computedExploreHref}
            style={actionPillStyle(false, 'neutral')}
          >
            🗺 Map
          </a>

          {/* Reset Filters Pill (rendered ONLY when any filter/location/query is active) */}
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={() => {
                const dest = locale !== 'en' ? `/?lang=${locale}` : '/';
                if (typeof window !== 'undefined') {
                  window.location.assign(dest);
                }
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                height: '34px',
                padding: '0 12px',
                borderRadius: '999px',
                border: '1px solid var(--sx-danger, #DC2626)',
                backgroundColor: 'var(--sx-danger-soft, #FEF2F2)',
                color: 'var(--sx-danger, #DC2626)',
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              × Reset
            </button>
          ) : null}
        </div>

        {/* Price Popover (anchored outside overflow-x strip so it never clips) */}
        {priceOpen ? (
          <div
            role="dialog"
            aria-label="Filter by Price Range"
            style={{
              position: 'absolute',
              top: 'calc(100% + 6px)',
              left: 0,
              width: 'min(320px, 100%)',
              zIndex: 55,
              backgroundColor: 'var(--sx-surface, #FFFFFF)',
              border: '1px solid var(--sx-border, #CBD5E1)',
              borderRadius: '14px',
              boxShadow:
                'var(--sx-shadow-lg, 0 16px 40px rgba(15, 23, 42, 0.14))',
              padding: '12px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div
              style={{
                fontSize: '11px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                color: 'var(--sx-ink-muted, #64748B)',
              }}
            >
              Quick Price Presets
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: '6px',
              }}
            >
              {PRICE_PRESETS.map((preset) => {
                const isSelected =
                  !minPrice.trim() && Number(maxPrice) === preset.maxPrice;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setMinPrice('');
                      setMaxPrice(String(preset.maxPrice));
                      navigateWithFilters({
                        minPrice: '',
                        maxPrice: String(preset.maxPrice),
                      });
                    }}
                    style={{
                      padding: '7px 8px',
                      borderRadius: '8px',
                      border: `1px solid ${
                        isSelected
                          ? 'var(--sx-brand, #7459D9)'
                          : 'var(--sx-border-subtle, #E2E8F0)'
                      }`,
                      backgroundColor: isSelected
                        ? 'var(--sx-brand-soft, #EDE7FF)'
                        : 'var(--sx-surface-subtle, #F8FAFC)',
                      color: isSelected
                        ? 'var(--sx-brand, #7459D9)'
                        : 'var(--sx-ink, #0F172A)',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '8px',
              }}
            >
              <input
                type="number"
                min={0}
                step={500}
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder="Min ₹"
                aria-label="Minimum Price in INR"
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: '9px',
                  border: '1px solid var(--sx-border, #CBD5E1)',
                  backgroundColor: 'var(--sx-surface-subtle, #F8FAFC)',
                  color: 'var(--sx-ink, #0F172A)',
                  fontSize: '13px',
                }}
              />
              <input
                type="number"
                min={0}
                step={500}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="Max ₹"
                aria-label="Maximum Price in INR"
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: '9px',
                  border: '1px solid var(--sx-border, #CBD5E1)',
                  backgroundColor: 'var(--sx-surface-subtle, #F8FAFC)',
                  color: 'var(--sx-ink, #0F172A)',
                  fontSize: '13px',
                }}
              />
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: '8px',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setMinPrice('');
                  setMaxPrice('');
                  navigateWithFilters({ minPrice: '', maxPrice: '' });
                }}
                style={{
                  flex: 1,
                  padding: '8px 10px',
                  borderRadius: '9px',
                  border: '1px solid var(--sx-border, #CBD5E1)',
                  backgroundColor: 'var(--sx-surface-elevated, #F1F5F9)',
                  color: 'var(--sx-ink, #0F172A)',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() =>
                  navigateWithFilters({
                    minPrice,
                    maxPrice,
                  })
                }
                style={{
                  flex: 1,
                  padding: '8px 10px',
                  borderRadius: '9px',
                  border: 'none',
                  backgroundColor: accentColor,
                  color: '#FFFFFF',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Apply
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
