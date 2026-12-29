'use client';

import type {
  ItemCondition,
  ListingType,
  LocalityDto,
  ModeKey,
  SortOrder,
} from '@sellox/contracts';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { ConsumerApiError, apiFetch } from '@/lib/consumerApi';

const RECENT_SEARCHES_KEY = 'sellox_recent_searches_v1';
const MAX_RECENT_SEARCHES = 6;

const NL_EXAMPLE_CHIPS: readonly string[] = [
  '10 cent plot in Thrissur',
  'Used Creta under 10L',
  'iPhone 14 Pro Kochi',
  'Free furniture nearby',
];

const LISTING_TYPE_PILLS: readonly {
  readonly value: ListingType | 'ALL';
  readonly label: string;
}[] = [
  { value: 'ALL', label: 'All' },
  { value: 'SALE', label: 'Sale' },
  { value: 'RENT', label: 'Rent' },
  { value: 'GIVEAWAY', label: 'Free' },
];

const CONDITION_PILLS: readonly {
  readonly value: ItemCondition | 'ALL';
  readonly label: string;
}[] = [
  { value: 'ALL', label: 'All' },
  { value: 'NEW', label: 'New' },
  { value: 'LIKE_NEW', label: 'Like New' },
  { value: 'GOOD', label: 'Good' },
  { value: 'FAIR', label: 'Fair' },
];

const SORT_OPTIONS: readonly {
  readonly value: SortOrder;
  readonly label: string;
}[] = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'newest', label: 'Newest First' },
  { value: 'nearest', label: 'Nearest to Hub' },
  { value: 'price_asc', label: 'Price: Low → High' },
  { value: 'price_desc', label: 'Price: High → Low' },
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
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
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

export interface HomeSearchBarProps {
  readonly locale?: string;
  readonly activeMode?: ModeKey;
  readonly activeCity?: string;
  readonly viewMode?: 'grid' | 'map';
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
}

export function HomeSearchBar({
  locale = 'en',
  activeMode = 'all',
  activeCity = 'all',
  viewMode = 'grid',
  initialQuery = '',
  initialSort = 'newest',
  initialMinPriceInr,
  initialMaxPriceInr,
  initialListingType = 'ALL',
  initialCondition = 'ALL',
  initialInspectedOnly = false,
  searchPlaceholder = 'Search plots, cars, phones, or localities…',
  submitLabel = 'Search',
  accentColor = 'var(--sx-brand, #7459D9)',
  targetPath = '/',
}: HomeSearchBarProps) {
  const [query, setQuery] = useState(initialQuery);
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

  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [localities, setLocalities] = useState<LocalityDto[]>([]);
  const [loadingLocalities, setLoadingLocalities] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const [voiceSupported, setVoiceSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    setRecentSearches(readRecentSearches());
    setVoiceSupported(getSpeechRecognitionCtor() !== null);
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    if (!dropdownOpen) {
      return;
    }
    const onMouseDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, [dropdownOpen]);

  // Debounced locality autocomplete (250ms)
  useEffect(() => {
    const trimmed = query.trim();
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
          const data = await apiFetch<LocalityDto[]>('/v1/localities', {
            method: 'GET',
            query: { q: trimmed, limit: 6 },
            auth: false,
            timeoutMs: 4000,
          });
          results = Array.isArray(data) ? data : [];
        } catch (err) {
          if (err instanceof ConsumerApiError && err.status === 404) {
            const fallbackData = await apiFetch<LocalityDto[]>(
              '/v1/localities/search',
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
  }, [query]);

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
      readonly listingType?: ListingType | 'ALL';
      readonly condition?: ItemCondition | 'ALL';
      readonly inspectedOnly?: boolean;
      readonly sort?: SortOrder;
      readonly minPrice?: string;
      readonly maxPrice?: string;
    }) => {
      const nextQ = (overrides?.q ?? query).trim();
      const nextListingType = overrides?.listingType ?? listingType;
      const nextCondition = overrides?.condition ?? condition;
      const nextInspectedOnly = overrides?.inspectedOnly ?? inspectedOnly;
      const nextSort = overrides?.sort ?? sort;
      const nextMinPrice = (overrides?.minPrice ?? minPrice).trim();
      const nextMaxPrice = (overrides?.maxPrice ?? maxPrice).trim();

      if (nextQ) {
        recordRecentSearch(nextQ);
      }

      const sp = new URLSearchParams();
      if (locale && locale !== 'en') {
        sp.set('lang', locale);
      }
      if (activeMode && activeMode !== 'all') {
        sp.set('mode', activeMode);
      }
      if (activeCity && activeCity !== 'all') {
        sp.set('city', activeCity);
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
      if (nextSort && nextSort !== 'newest') {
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
      setDropdownOpen(false);
      if (typeof window !== 'undefined') {
        window.location.assign(dest);
      }
    },
    [
      activeCity,
      activeMode,
      condition,
      inspectedOnly,
      listingType,
      locale,
      maxPrice,
      minPrice,
      query,
      recordRecentSearch,
      sort,
      targetPath,
      viewMode,
    ],
  );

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
    recognition.lang = locale && locale !== 'en' ? `${locale}-IN` : 'en-IN';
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

  const showDropdown =
    dropdownOpen &&
    (localities.length > 0 ||
      loadingLocalities ||
      (query.trim().length < 2 && recentSearches.length > 0));

  return (
    <div
      ref={containerRef}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        width: '100%',
      }}
    >
      <form
        action={targetPath}
        method="get"
        role="search"
        aria-label="Search Marketplace Listings"
        onSubmit={handleSubmit}
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '8px',
          alignItems: 'center',
          width: '100%',
        }}
      >
        {locale !== 'en' ? <input type="hidden" name="lang" value={locale} /> : null}
        {activeMode !== 'all' ? (
          <input type="hidden" name="mode" value={activeMode} />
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

        {/* Search input + Voice + Dropdown */}
        <div
          style={{
            position: 'relative',
            flex: '1 1 260px',
            minWidth: '200px',
          }}
        >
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
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              backgroundColor: 'var(--sx-surface, #FFFFFF)',
              border: '1px solid var(--sx-border, #CBD5E1)',
              borderRadius: '10px',
              paddingRight: '6px',
            }}
          >
            <span
              aria-hidden="true"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                paddingLeft: '12px',
                color: 'var(--sx-ink-muted, #64748B)',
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
              name="q"
              type="search"
              autoComplete="off"
              value={query}
              onFocus={() => setDropdownOpen(true)}
              onChange={(event) => {
                setQuery(event.target.value);
                setDropdownOpen(true);
              }}
              placeholder={searchPlaceholder}
              style={{
                flex: 1,
                minWidth: 0,
                padding: '10px 10px',
                border: 'none',
                outline: 'none',
                fontSize: '14px',
                color: 'var(--sx-ink, #0F172A)',
                backgroundColor: 'transparent',
              }}
            />
            {voiceSupported ? (
              <button
                type="button"
                onClick={handleVoiceToggle}
                aria-label={isListening ? 'Stop voice search' : 'Voice search'}
                title={isListening ? 'Listening… click to stop' : 'Voice search'}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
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
          </div>

          {/* Locality Autocomplete + Recent Searches Dropdown */}
          {showDropdown ? (
            <div
              role="listbox"
              aria-label="Search suggestions"
              style={{
                position: 'absolute',
                top: 'calc(100% + 6px)',
                left: 0,
                right: 0,
                zIndex: 50,
                backgroundColor: 'var(--sx-surface, #FFFFFF)',
                border: '1px solid var(--sx-border, #CBD5E1)',
                borderRadius: '12px',
                boxShadow: 'var(--sx-shadow-lg, 0 16px 40px rgba(15, 23, 42, 0.14))',
                padding: '8px',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
              }}
            >
              {query.trim().length >= 2 ? (
                <>
                  <div
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      color: 'var(--sx-ink-muted, #64748B)',
                      padding: '4px 8px',
                    }}
                  >
                    {loadingLocalities ? 'Searching localities…' : 'Matching Localities'}
                  </div>
                  {localities.map((loc) => (
                    <button
                      key={loc.id}
                      type="button"
                      role="option"
                      aria-selected="false"
                      onClick={() => {
                        const label = `${loc.name}, ${loc.district}`;
                        setQuery(label);
                        navigateWithFilters({ q: label });
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px',
                        width: '100%',
                        textAlign: 'left',
                        padding: '8px 10px',
                        borderRadius: '8px',
                        border: 'none',
                        backgroundColor: 'transparent',
                        color: 'var(--sx-ink, #0F172A)',
                        fontSize: '13.5px',
                        cursor: 'pointer',
                      }}
                    >
                      <span>
                        <strong>{loc.name}</strong>{' '}
                        <span style={{ color: 'var(--sx-ink-muted, #64748B)' }}>
                          · {loc.district}, {loc.state}
                        </span>
                      </span>
                      {typeof loc.activeListingsCount === 'number' ? (
                        <span
                          style={{
                            fontSize: '11.5px',
                            fontWeight: 600,
                            color: 'var(--sx-ink-muted, #64748B)',
                            fontVariantNumeric: 'tabular-nums',
                          }}
                        >
                          {loc.activeListingsCount} listings
                        </span>
                      ) : null}
                    </button>
                  ))}
                </>
              ) : (
                <>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '4px 8px',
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
                          padding: '7px 10px',
                          borderRadius: '8px',
                          border: 'none',
                          backgroundColor: 'transparent',
                          color: 'var(--sx-ink, #0F172A)',
                          fontSize: '13.5px',
                          cursor: 'pointer',
                        }}
                      >
                        {term}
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
                          padding: '4px 8px',
                        }}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </>
              )}
            </div>
          ) : null}
        </div>

        <input
          name="minPrice"
          type="number"
          min={0}
          step={100}
          value={minPrice}
          onChange={(e) => setMinPrice(e.target.value)}
          placeholder="Min ₹"
          aria-label="Minimum Price in INR"
          style={{
            width: '96px',
            padding: '10px 10px',
            borderRadius: '10px',
            border: '1px solid var(--sx-border, #CBD5E1)',
            fontSize: '13px',
            color: 'var(--sx-ink, #0F172A)',
            backgroundColor: 'var(--sx-surface, #FFFFFF)',
          }}
        />
        <input
          name="maxPrice"
          type="number"
          min={0}
          step={100}
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
          placeholder="Max ₹"
          aria-label="Maximum Price in INR"
          style={{
            width: '96px',
            padding: '10px 10px',
            borderRadius: '10px',
            border: '1px solid var(--sx-border, #CBD5E1)',
            fontSize: '13px',
            color: 'var(--sx-ink, #0F172A)',
            backgroundColor: 'var(--sx-surface, #FFFFFF)',
          }}
        />
        <select
          name="sort"
          value={sort}
          onChange={(e) => {
            const nextSort = e.target.value as SortOrder;
            setSort(nextSort);
            navigateWithFilters({ sort: nextSort });
          }}
          aria-label="Sort Listings"
          style={{
            padding: '10px 12px',
            borderRadius: '10px',
            border: '1px solid var(--sx-border, #CBD5E1)',
            fontSize: '13px',
            fontWeight: 600,
            color: 'var(--sx-ink, #0F172A)',
            backgroundColor: 'var(--sx-surface, #FFFFFF)',
          }}
        >
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <button
          type="submit"
          style={{
            padding: '10px 18px',
            borderRadius: '10px',
            border: 'none',
            backgroundColor: accentColor,
            color: '#FFFFFF',
            fontSize: '14px',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          {submitLabel}
        </button>
      </form>

      {/* Natural-Language Quick Example Chips */}
      <div
        aria-label="Example natural language searches"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '6px',
        }}
      >
        <span
          style={{
            fontSize: '11.5px',
            fontWeight: 700,
            color: 'var(--sx-ink-muted, #64748B)',
          }}
        >
          Try:
        </span>
        {NL_EXAMPLE_CHIPS.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => {
              setQuery(example);
              navigateWithFilters({ q: example });
            }}
            style={{
              padding: '4px 10px',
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

      {/* Compact Filter Pills: Listing Type, Condition, Inspected Only */}
      <div
        aria-label="Quick listing filters"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '12px',
        }}
      >
        <div
          role="group"
          aria-label="Listing Type"
          style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '5px' }}
        >
          <span
            style={{
              fontSize: '11.5px',
              fontWeight: 700,
              color: 'var(--sx-ink-muted, #64748B)',
              marginRight: '2px',
            }}
          >
            Type:
          </span>
          {LISTING_TYPE_PILLS.map((pill) => {
            const active = listingType === pill.value;
            return (
              <button
                key={pill.value}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setListingType(pill.value);
                  navigateWithFilters({ listingType: pill.value });
                }}
                style={{
                  padding: '4px 10px',
                  borderRadius: '999px',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  backgroundColor: active
                    ? 'var(--sx-brand, #7459D9)'
                    : 'var(--sx-surface-subtle, #F8FAFC)',
                  color: active ? '#FFFFFF' : 'var(--sx-ink-secondary, #334155)',
                  border: active
                    ? '1px solid var(--sx-brand, #7459D9)'
                    : '1px solid var(--sx-border, #CBD5E1)',
                }}
              >
                {pill.label}
              </button>
            );
          })}
        </div>

        <div
          role="group"
          aria-label="Item Condition"
          style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '5px' }}
        >
          <span
            style={{
              fontSize: '11.5px',
              fontWeight: 700,
              color: 'var(--sx-ink-muted, #64748B)',
              marginRight: '2px',
            }}
          >
            Condition:
          </span>
          {CONDITION_PILLS.map((pill) => {
            const active = condition === pill.value;
            return (
              <button
                key={pill.value}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setCondition(pill.value);
                  navigateWithFilters({ condition: pill.value });
                }}
                style={{
                  padding: '4px 10px',
                  borderRadius: '999px',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  backgroundColor: active
                    ? 'var(--sx-brand, #7459D9)'
                    : 'var(--sx-surface-subtle, #F8FAFC)',
                  color: active ? '#FFFFFF' : 'var(--sx-ink-secondary, #334155)',
                  border: active
                    ? '1px solid var(--sx-brand, #7459D9)'
                    : '1px solid var(--sx-border, #CBD5E1)',
                }}
              >
                {pill.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          aria-pressed={inspectedOnly}
          onClick={() => {
            const next = !inspectedOnly;
            setInspectedOnly(next);
            navigateWithFilters({ inspectedOnly: next });
          }}
          style={{
            padding: '4px 11px',
            borderRadius: '999px',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
            backgroundColor: inspectedOnly
              ? 'var(--sx-success, #059669)'
              : 'var(--sx-surface-subtle, #F8FAFC)',
            color: inspectedOnly ? '#FFFFFF' : 'var(--sx-ink-secondary, #334155)',
            border: inspectedOnly
              ? '1px solid var(--sx-success, #059669)'
              : '1px solid var(--sx-border, #CBD5E1)',
          }}
        >
          ✓ Inspected Only
        </button>
      </div>
    </div>
  );
}
