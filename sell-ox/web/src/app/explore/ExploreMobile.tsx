'use client';

import type {
  CategoryNodeDto,
  ListingCardDto,
  MapPinDto,
  ModeKey,
  SafeMeetSpotDto,
} from '@sellox/contracts';
import { MODE_KEYS } from '@sellox/contracts';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useT, useWebLocale } from '../../components/LocaleProvider';
import { ModePinIcon } from '../../components/MapPricePin';
import { SxIcon } from '../../components/SxIcon';
import { MODE_THEMES, formatCompactInr } from '../../lib/consumerApi';
import { INDIAN_STATES_AND_UTS } from '../../lib/webApiClient';

/** Reports `?mode=` changes made by the top bar while the map stays mounted. */
export function ExploreModeSync({
  onModeParam,
}: {
  readonly onModeParam: (mode: string | null) => void;
}) {
  const modeParam = useSearchParams()?.get('mode') ?? null;
  const lastRef = useRef<string | null>(modeParam);
  useEffect(() => {
    if (lastRef.current === modeParam) return;
    lastRef.current = modeParam;
    onModeParam(modeParam);
  }, [modeParam, onModeParam]);
  return null;
}

function useEscape(onEscape: () => void): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onEscape();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onEscape]);
}

// ============================================================================
// Distance & area sheet (the app's SxRadiusSelectorSheet)
// ============================================================================

const SHEET_RADIUS_PRESETS = [1, 3, 5, 10, 25, 50, 100, 200] as const;

export type AreaSelection =
  | { readonly scope: 'viewport' }
  | { readonly scope: 'radius'; readonly km: number }
  | { readonly scope: 'state'; readonly state: string }
  | { readonly scope: 'india' };

export function ExploreDistanceSheet({
  initialScope,
  initialRadiusKm,
  initialState,
  onApply,
  onClose,
}: {
  readonly initialScope: AreaSelection['scope'];
  readonly initialRadiusKm: number;
  readonly initialState: string;
  readonly onApply: (selection: AreaSelection) => void;
  readonly onClose: () => void;
}) {
  const t = useT();
  const [scope, setScope] = useState<AreaSelection['scope']>(initialScope);
  const [km, setKm] = useState<number>(initialRadiusKm);
  const [stateName, setStateName] = useState<string>(initialState || 'Kerala');
  const [stateQuery, setStateQuery] = useState<string>('');
  useEscape(onClose);

  const badge =
    scope === 'viewport'
      ? t('exploreOffMapArea')
      : scope === 'india'
        ? t('exploreAllIndiaLabel')
        : scope === 'state'
          ? stateName
          : t('exploreRadiusKm', { km });

  const states = useMemo(() => {
    const query = stateQuery.trim().toLowerCase();
    return query
      ? INDIAN_STATES_AND_UTS.filter((s) => s.toLowerCase().includes(query))
      : INDIAN_STATES_AND_UTS;
  }, [stateQuery]);

  const chip = (
    key: string,
    selected: boolean,
    label: string,
    onClick: () => void,
    icon?: string,
  ) => (
    <button
      key={key}
      type="button"
      className="sx-explore-chip"
      aria-pressed={selected}
      onClick={onClick}
    >
      {selected ? (
        <SxIcon name="check" size={16} strokeWidth={2.4} />
      ) : icon ? (
        <SxIcon name={icon} size={16} />
      ) : null}
      {label}
    </button>
  );

  return (
    <div className="sx-explore-sheet-layer">
      <div className="sx-explore-scrim" aria-hidden="true" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('exploreRadiusTitle')}
        className="sx-explore-sheet"
      >
        <span className="sx-explore-sheet-handle" aria-hidden="true" />
        <div className="sx-explore-sheet-head">
          <h2>{t('exploreRadiusTitle')}</h2>
          <strong>{badge}</strong>
        </div>
        <div className="sx-explore-sheet-body">
          <div className="sx-explore-chip-wrap">
            {chip(
              'viewport',
              scope === 'viewport',
              t('exploreOffMapArea'),
              () => setScope('viewport'),
              'layers',
            )}
            {SHEET_RADIUS_PRESETS.map((preset) =>
              chip(
                `${preset}km`,
                scope === 'radius' && km === preset,
                t('exploreRadiusKm', { km: preset }),
                () => {
                  setScope('radius');
                  setKm(preset);
                },
              ),
            )}
            {chip(
              'state',
              scope === 'state',
              scope === 'state'
                ? `${t('exploreStateScopeLabel')}: ${stateName}`
                : t('exploreStateScopeLabel'),
              () => setScope('state'),
              'map',
            )}
            {chip(
              'india',
              scope === 'india',
              t('exploreAllIndiaLabel'),
              () => setScope('india'),
              'public',
            )}
          </div>

          {scope === 'radius' ? (
            <input
              type="range"
              className="sx-explore-slider"
              min={1}
              max={200}
              value={km}
              aria-label={t('exploreDistance')}
              aria-valuetext={t('exploreRadiusKm', { km })}
              onChange={(e) => setKm(Number(e.target.value))}
            />
          ) : null}

          {scope === 'state' ? (
            <>
              <input
                type="search"
                className="sx-explore-field"
                value={stateQuery}
                placeholder={t('exploreSelectStateHint')}
                aria-label={t('exploreSelectStateHint')}
                onChange={(e) => setStateQuery(e.target.value)}
              />
              <div className="sx-explore-state-list">
                {states.map((name) => (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={name === stateName}
                    onClick={() => setStateName(name)}
                  >
                    <span>{name}</span>
                    {name === stateName ? (
                      <SxIcon name="check_circle" size={20} />
                    ) : null}
                  </button>
                ))}
              </div>
            </>
          ) : null}
        </div>
        <div className="sx-explore-sheet-foot">
          <button
            type="button"
            className="sx-explore-btn sx-explore-btn-primary"
            onClick={() =>
              onApply(
                scope === 'radius'
                  ? { scope, km }
                  : scope === 'state'
                    ? { scope, state: stateName }
                    : { scope },
              )
            }
          >
            {t('exploreApplyRadius')} · {badge}
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Bottom listing carousel (the app's SxMapPeekCarousel)
// ============================================================================

export interface PeekEntry {
  readonly id: string;
  readonly card: ListingCardDto | null;
  readonly pin: MapPinDto | null;
  readonly metaLine: string;
}

function CompactVerdictBadge({
  verdict,
}: {
  readonly verdict: string | undefined;
}) {
  const t = useT();
  const spec =
    verdict === 'GOOD'
      ? (['great-deal', 'trending_down', 'shellFairPriceGreatCompact'] as const)
      : verdict === 'FAIR'
        ? (['fair-price', 'check_circle', 'shellFairPriceFairCompact'] as const)
        : verdict === 'HIGH'
          ? (['slightly-high', 'trending_up', 'shellFairPriceHighCompact'] as const)
          : null;
  if (!spec) return null;
  const [tone, icon, labelKey] = spec;
  return (
    <span
      className="sx-explore-verdict"
      style={{
        color: `var(--sx-fp-${tone})`,
        backgroundColor: `var(--sx-fp-${tone}-soft)`,
      }}
    >
      <SxIcon name={icon} size={13} strokeWidth={2.2} />
      {t(labelKey)}
    </span>
  );
}

function PeekCard({
  entry,
  selected,
  watched,
  imageBroken,
  onImageError,
  onToggleWatch,
}: {
  readonly entry: PeekEntry;
  readonly selected: boolean;
  readonly watched: boolean;
  readonly imageBroken: boolean;
  readonly onImageError: () => void;
  readonly onToggleWatch: () => void;
}) {
  const t = useT();
  const { id, card, pin } = entry;
  const modeKey: ModeKey = card?.modeKey ?? pin?.modeKey ?? 'all';
  const title = card?.title ?? pin?.title ?? pin?.publicCode ?? '';
  const imageUrl =
    card?.thumbnail?.variants?.card720 ??
    card?.thumbnail?.variants?.thumb320 ??
    pin?.thumbnailUrl ??
    null;
  const fullPrice = card
    ? card.price.formatted
    : pin
      ? pin.shortPrice || formatCompactInr(pin.priceInr)
      : '';
  const landUnit =
    card?.categoryKey === 'real_estate.land'
      ? (card.price.pricePerUnit?.formatted ?? null)
      : null;
  const specs = (card?.cardSpecs ?? []).slice(0, 3);
  const seller = card?.seller ?? null;

  return (
    <article className="sx-explore-peek-card" data-id={id} data-selected={selected}>
      <div className="sx-explore-peek-thumb">
        {imageUrl && !imageBroken ? (
          <img src={imageUrl} alt="" draggable={false} onError={onImageError} />
        ) : (
          <ModePinIcon
            modeKey={modeKey}
            color={(MODE_THEMES[modeKey] ?? MODE_THEMES.all).accent}
            size={30}
          />
        )}
      </div>
      <div className="sx-explore-peek-info">
        <div className="sx-explore-peek-top">
          <div className="sx-explore-peek-price">
            <strong>{landUnit ?? fullPrice}</strong>
            <CompactVerdictBadge
              verdict={card?.fairPriceVerdict ?? pin?.priceVerdict}
            />
            {landUnit ? (
              <small>{t('shellListingTotalPrice', { price: fullPrice })}</small>
            ) : null}
          </div>
          <button
            type="button"
            className="sx-explore-peek-heart"
            aria-pressed={watched}
            aria-label={
              watched ? t('shellWatchlistRemove') : t('shellWatchlistAdd')
            }
            onClick={onToggleWatch}
          >
            <SxIcon name="favorite" size={22} />
          </button>
        </div>
        <Link
          href={`/listing/${encodeURIComponent(id)}`}
          className="sx-explore-peek-title"
          draggable={false}
        >
          {title}
        </Link>
        {specs.length > 0 ? (
          <div className="sx-explore-peek-specs">
            {specs.map((spec) => (
              <span key={spec.key}>{spec.valueText}</span>
            ))}
          </div>
        ) : null}
        {entry.metaLine ? (
          <div className="sx-explore-peek-meta">{entry.metaLine}</div>
        ) : null}
        {seller ? (
          <div className="sx-explore-peek-seller">
            {seller.verifications.length > 0 ? (
              <SxIcon name="verified" size={14} color="var(--sx-success)" />
            ) : null}
            <span>{seller.displayName}</span>
            {seller.ratingAvg !== null ? (
              <b>
                <SxIcon name="star" size={13} color="var(--sx-gold)" />
                {seller.ratingAvg.toFixed(1)}
              </b>
            ) : null}
          </div>
        ) : null}
      </div>
    </article>
  );
}

function PeekCarousel({
  entries,
  selectedId,
  onSettle,
  watchedMap,
  brokenImgMap,
  onImageError,
  onToggleWatch,
}: {
  readonly entries: readonly PeekEntry[];
  readonly selectedId: string | null;
  readonly onSettle: (entry: PeekEntry) => void;
  readonly watchedMap: Readonly<Record<string, boolean>>;
  readonly brokenImgMap: Readonly<Record<string, true>>;
  readonly onImageError: (id: string) => void;
  readonly onToggleWatch: (id: string) => void;
}) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Only a swipe by the visitor selects a listing; scrolling to a tapped pin does not.
  const userSwipeRef = useRef<boolean>(false);
  const firstId = entries[0]?.id ?? null;

  useEffect(
    () => () => {
      if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
    },
    [],
  );

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const node = selectedId
      ? scroller.querySelector<HTMLElement>(`[data-id="${CSS.escape(selectedId)}"]`)
      : null;
    scroller.scrollTo({
      left: node
        ? node.offsetLeft - (scroller.clientWidth - node.offsetWidth) / 2
        : 0,
      behavior: node ? 'smooth' : 'auto',
    });
  }, [selectedId, firstId]);

  const handleScroll = () => {
    if (!userSwipeRef.current) return;
    if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
    settleTimerRef.current = setTimeout(() => {
      userSwipeRef.current = false;
      const scroller = scrollerRef.current;
      if (!scroller) return;
      const middle = scroller.scrollLeft + scroller.clientWidth / 2;
      let bestIndex = -1;
      let bestGap = Infinity;
      Array.from(scroller.children).forEach((child, index) => {
        const el = child as HTMLElement;
        const gap = Math.abs(el.offsetLeft + el.offsetWidth / 2 - middle);
        if (gap < bestGap) {
          bestGap = gap;
          bestIndex = index;
        }
      });
      const entry = entries[bestIndex];
      if (entry && entry.id !== selectedId) onSettle(entry);
    }, 160);
  };

  return (
    <div
      ref={scrollerRef}
      className="sx-explore-peek"
      role="group"
      aria-label="Map Peek Listings Carousel"
      onScroll={handleScroll}
      onPointerDown={() => {
        userSwipeRef.current = true;
      }}
      onPointerUp={() => {
        userSwipeRef.current = false;
      }}
      onWheel={() => {
        userSwipeRef.current = true;
      }}
    >
      {entries.map((entry) => (
        <PeekCard
          key={entry.id}
          entry={entry}
          selected={entry.id === selectedId}
          watched={Boolean(watchedMap[entry.id])}
          imageBroken={Boolean(brokenImgMap[entry.id])}
          onImageError={() => onImageError(entry.id)}
          onToggleWatch={() => onToggleWatch(entry.id)}
        />
      ))}
    </div>
  );
}

// ============================================================================
// Floating map chrome
// ============================================================================

export interface ExploreMobileChromeProps {
  readonly activeMode: ModeKey;
  readonly modeLabelKeys: Readonly<Record<ModeKey, string>>;
  readonly categories: readonly CategoryNodeDto[];
  readonly selectedCategoryKey: string | null;
  readonly onSelectMode: (mode: ModeKey) => void;
  readonly onSelectCategory: (key: string | null) => void;
  readonly areaLabel: string;
  readonly areaScope: AreaSelection['scope'];
  readonly onOpenDistance: () => void;
  readonly loading: boolean;
  readonly failed: boolean;
  readonly totalInView: number;
  readonly shownCount: number;
  readonly heatmapOn: boolean;
  readonly heatmapThreshold: number;
  readonly onToggleHeatmap: () => void;
  readonly safeSpotsOn: boolean;
  readonly safeSpotsCount: number;
  readonly onToggleSafeSpots: () => void;
  readonly filterCount: number;
  readonly onOpenFilters: () => void;
  readonly compareIds: readonly string[];
  readonly notice: string | null;
  readonly showTooMany: boolean;
  readonly canZoomIn: boolean;
  readonly onZoomIn: () => void;
  readonly onDismissTooMany: () => void;
  readonly browseHref: string;
  readonly showEmpty: boolean;
  readonly widenLabel: string | null;
  readonly onWiden: () => void;
  readonly onClearFilters: () => void;
  readonly onDismissEmpty: () => void;
  readonly onRetry: () => void;
  readonly showSearchThisArea: boolean;
  readonly onSearchThisArea: () => void;
  readonly canZoomBack: boolean;
  readonly onZoomBack: () => void;
  readonly zoomTarget: 'plot' | 'ad' | null;
  readonly onZoomToTarget: () => void;
  readonly hasGps: boolean;
  readonly locating: boolean;
  readonly onLocate: () => void;
  readonly onOpenList: () => void;
  readonly entries: readonly PeekEntry[];
  readonly selectedId: string | null;
  readonly onSettleEntry: (entry: PeekEntry) => void;
  readonly watchedMap: Readonly<Record<string, boolean>>;
  readonly brokenImgMap: Readonly<Record<string, true>>;
  readonly onImageError: (id: string) => void;
  readonly onToggleWatch: (id: string) => void;
  readonly safeSpot: SafeMeetSpotDto | null;
  readonly onCloseSafeSpot: () => void;
  readonly attribution: ReactNode;
}

export function ExploreMobileChrome(props: ExploreMobileChromeProps) {
  const t = useT();
  const { locale } = useWebLocale();
  const isAllMode = props.activeMode === 'all';

  const railChip = (
    key: string,
    selected: boolean,
    label: string,
    onClick: () => void,
  ) => (
    <button
      key={key}
      type="button"
      className="sx-explore-chip"
      aria-pressed={selected}
      onClick={onClick}
    >
      {selected ? <SxIcon name="check" size={17} strokeWidth={2.4} /> : null}
      {label}
    </button>
  );

  const toolChip = (
    icon: string,
    label: string,
    pressed: boolean | undefined,
    onClick: () => void,
    iconColor = 'var(--sx-mode-primary)',
  ) => (
    <button
      type="button"
      className="sx-explore-chip sx-explore-chip-tool"
      aria-pressed={pressed}
      onClick={onClick}
    >
      <SxIcon
        name={pressed ? 'check' : icon}
        size={17}
        color={iconColor}
        strokeWidth={pressed ? 2.4 : 1.9}
      />
      {label}
    </button>
  );

  return (
    <div className="sx-explore-chrome">
      {props.loading ? (
        <div className="sx-explore-progress" role="status" aria-label={t('statusLoading')} />
      ) : null}

      <div className="sx-explore-chrome-top">
        {isAllMode || props.categories.length > 0 ? (
          <div className="sx-explore-rail" role="group" aria-label={t('browseByCategory')}>
            {railChip(
              'all',
              isAllMode || props.selectedCategoryKey === null,
              t('exploreAllSubCategories'),
              () => props.onSelectCategory(null),
            )}
            {isAllMode
              ? MODE_KEYS.filter((mode) => mode !== 'all').map((mode) =>
                  railChip(mode, false, t(props.modeLabelKeys[mode]), () =>
                    props.onSelectMode(mode),
                  ),
                )
              : props.categories.map((cat) =>
                  railChip(
                    cat.key,
                    props.selectedCategoryKey === cat.key,
                    (cat.names as Readonly<Record<string, string | undefined>> | undefined)?.[locale] ?? cat.name,
                    () =>
                      props.onSelectCategory(
                        props.selectedCategoryKey === cat.key ? null : cat.key,
                      ),
                  ),
                )}
          </div>
        ) : null}

        <div className="sx-explore-rail" role="group" aria-label={t('actionFilter')}>
          <button
            type="button"
            className="sx-explore-chip sx-explore-chip-tool"
            data-active={props.areaScope !== 'viewport'}
            aria-haspopup="dialog"
            onClick={props.onOpenDistance}
          >
            <SxIcon
              name={props.areaScope === 'india' ? 'public' : 'radar'}
              size={17}
            />
            {props.areaLabel}
          </button>
          {!props.loading || props.totalInView > 0 ? (
            <span className="sx-explore-count" role="status">
              {t('listingsInViewCount', { count: props.totalInView })}
            </span>
          ) : null}
          {props.compareIds.length > 0 ? (
            <Link
              className="sx-explore-chip sx-explore-chip-tool"
              data-active="true"
              href={`/compare?ids=${encodeURIComponent(props.compareIds.join(','))}`}
            >
              <SxIcon name="compare_arrows" size={17} />
              {t('savedCompareCta', { count: props.compareIds.length })}
            </Link>
          ) : null}
          {toolChip('layers', t('exploreHeatmap'), props.heatmapOn, props.onToggleHeatmap)}
          {toolChip(
            'shield',
            props.safeSpotsOn
              ? `${t('exploreSafeMeetSpot')} (${props.safeSpotsCount})`
              : t('exploreSafeMeetSpot'),
            props.safeSpotsOn,
            props.onToggleSafeSpots,
            'var(--sx-success)',
          )}
          <button
            type="button"
            className="sx-explore-chip sx-explore-chip-tool"
            data-active={props.filterCount > 0}
            aria-haspopup="dialog"
            onClick={props.onOpenFilters}
          >
            <SxIcon name="tune" size={17} color="var(--sx-mode-primary)" />
            {t('actionFilter')}
            {props.filterCount > 0 ? ` (${props.filterCount})` : ''}
          </button>
        </div>

        {props.notice ? (
          <div className="sx-explore-panel sx-explore-notice" role="status">
            {props.notice}
          </div>
        ) : null}

        {props.heatmapOn ? (
          <div className="sx-explore-panel sx-explore-panel-row">
            <SxIcon name="layers" size={18} color="var(--sx-mode-primary)" />
            <div>
              <strong>{t('exploreHeatmapTitle')}</strong>
              <p>
                {t('exploreHeatmapThresholdNote', {
                  threshold: props.heatmapThreshold,
                })}
              </p>
            </div>
            <button
              type="button"
              className="sx-explore-icon-btn"
              aria-label={t('exploreHeatmapHideOverlay')}
              onClick={props.onToggleHeatmap}
            >
              <SxIcon name="close" size={18} />
            </button>
          </div>
        ) : null}

        {props.showTooMany ? (
          <div className="sx-explore-panel sx-explore-toomany" role="status">
            <div className="sx-explore-panel-row">
              <SxIcon name="zoom_in_map" size={18} color="var(--sx-mode-primary)" />
              <div>
                <strong>{t('exploreZoomInBannerTitle')}</strong>
                <p>
                  {t('exploreZoomInBannerSubtitle', {
                    shownCount: props.shownCount,
                    totalCount: props.totalInView,
                  })}
                </p>
              </div>
              <button
                type="button"
                className="sx-explore-icon-btn"
                aria-label={t('exploreDismiss')}
                onClick={props.onDismissTooMany}
              >
                <SxIcon name="close" size={18} />
              </button>
            </div>
            <div className="sx-explore-panel-actions">
              <button
                type="button"
                className="sx-explore-btn sx-explore-btn-primary"
                disabled={!props.canZoomIn}
                onClick={props.onZoomIn}
              >
                <SxIcon name="add" size={17} strokeWidth={2.2} />
                {t('exploreZoomIn')}
              </button>
              <Link className="sx-explore-btn" href={props.browseHref}>
                <SxIcon name="list" size={17} />
                {t('exploreViewAllInList', { totalCount: props.totalInView })}
              </Link>
            </div>
          </div>
        ) : null}
      </div>

      <div className="sx-explore-dock">
        <div className="sx-explore-dock-row">
          <div className="sx-explore-stack">
            {props.showSearchThisArea ? (
              <button
                type="button"
                className="sx-explore-btn sx-explore-btn-primary"
                onClick={props.onSearchThisArea}
              >
                <SxIcon name="refresh" size={18} />
                <span>{t('exploreSearchThisArea')}</span>
              </button>
            ) : null}
            {props.canZoomBack ? (
              <button type="button" className="sx-explore-btn" onClick={props.onZoomBack}>
                <SxIcon name="undo" size={18} />
                <span>{t('exploreZoomBack')}</span>
              </button>
            ) : null}
            {props.zoomTarget ? (
              <button
                type="button"
                className="sx-explore-btn sx-explore-btn-accent"
                onClick={props.onZoomToTarget}
              >
                <SxIcon name="zoom_in" size={18} />
                <span>
                  {props.zoomTarget === 'plot'
                    ? t('exploreZoomToPlot')
                    : t('exploreZoomToAd')}
                </span>
              </button>
            ) : null}
          </div>

          <div className="sx-explore-fabs">
            <button
              type="button"
              className="sx-explore-locate"
              data-active={props.hasGps}
              data-busy={props.locating}
              aria-label={t('exploreMyLocation')}
              disabled={props.locating}
              onClick={props.onLocate}
            >
              <SxIcon name={props.locating ? 'refresh' : 'my_location'} size={22} />
            </button>
            <Link className="sx-explore-btn sx-explore-btn-primary" href="/assistant">
              <SxIcon name="auto_awesome" size={18} />
              <span>{t('exploreAskAi')}</span>
            </Link>
            <button type="button" className="sx-explore-btn" onClick={props.onOpenList}>
              <SxIcon name="list" size={20} />
              <span>{t('exploreListView')}</span>
            </button>
          </div>
        </div>

        {props.attribution}

        {props.safeSpot ? (
          <div className="sx-explore-panel sx-explore-spot" role="dialog" aria-label={t('exploreSafeMeetSpot')}>
            <div className="sx-explore-panel-row">
              <SxIcon name="shield" size={20} color="var(--sx-success)" />
              <div>
                <strong>{props.safeSpot.name}</strong>
                <p>{props.safeSpot.address}</p>
                <p className="sx-explore-spot-tags">
                  {[
                    props.safeSpot.hasCctv ? 'CCTV' : null,
                    props.safeSpot.is24Hours ? t('exploreSafeMeetSpot24Hours') : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
              <button
                type="button"
                className="sx-explore-icon-btn"
                aria-label={t('actionClose')}
                onClick={props.onCloseSafeSpot}
              >
                <SxIcon name="close" size={18} />
              </button>
            </div>
          </div>
        ) : props.showEmpty ? (
          <div className="sx-explore-panel sx-explore-empty" role="status">
            <div className="sx-explore-panel-row">
              <strong>
                {props.failed ? t('exploreErrorLoadingMap') : t('exploreEmptyTitle')}
              </strong>
              <button
                type="button"
                className="sx-explore-icon-btn"
                aria-label={t('exploreHideBannerTooltip')}
                onClick={props.onDismissEmpty}
              >
                <SxIcon name="close" size={20} />
              </button>
            </div>
            <div className="sx-explore-panel-actions">
              {props.failed ? (
                <button
                  type="button"
                  className="sx-explore-btn sx-explore-btn-primary"
                  onClick={props.onRetry}
                >
                  {t('exploreRetry')}
                </button>
              ) : (
                <>
                  {props.widenLabel ? (
                    <button
                      type="button"
                      className="sx-explore-btn sx-explore-btn-primary"
                      onClick={props.onWiden}
                    >
                      {props.widenLabel}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="sx-explore-btn"
                    onClick={props.onClearFilters}
                  >
                    {t('exploreClearFilters')}
                  </button>
                </>
              )}
            </div>
          </div>
        ) : props.entries.length > 0 ? (
          <PeekCarousel
            entries={props.entries}
            selectedId={props.selectedId}
            onSettle={props.onSettleEntry}
            watchedMap={props.watchedMap}
            brokenImgMap={props.brokenImgMap}
            onImageError={props.onImageError}
            onToggleWatch={props.onToggleWatch}
          />
        ) : null}
      </div>
    </div>
  );
}
