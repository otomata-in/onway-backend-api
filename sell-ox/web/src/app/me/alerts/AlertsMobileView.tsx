'use client';

import type { AlertFrequency, SavedSearchDto } from '@sellox/contracts';
import Link from 'next/link';
import { useState } from 'react';
import { useWebLocale } from '../../../components/LocaleProvider';
import { MobileBarActions } from '../../../components/MobileBarSlot';
import { SxIcon } from '../../../components/SxIcon';
import {
  MODE_BADGES,
  formatListPrice,
  formatListRelative,
} from '../saved/mobileListHelpers';

const FREQUENCY_KEYS: readonly (readonly [AlertFrequency, string])[] = [
  ['INSTANT', 'alertsFrequencyInstant'],
  ['DAILY', 'alertsFrequencyDaily'],
  ['WEEKLY', 'alertsFrequencyWeekly'],
  ['OFF', 'alertsFrequencyOff'],
];

function readAmount(value: unknown): number | null {
  const amount = typeof value === 'string' ? Number(value) : value;
  return typeof amount === 'number' && Number.isFinite(amount) ? amount : null;
}

/** Filter chips of a saved search, in the app's order (`buildFilterChipLabels`). */
function filterLabels(item: SavedSearchDto): string[] {
  const labels: string[] = [];
  const query = item.queryText?.trim();
  if (query) labels.push(`"${query}"`);
  const min = readAmount(item.filtersJson['priceMin']);
  const max = readAmount(item.filtersJson['priceMax']);
  if (min !== null && max !== null) {
    labels.push(`${formatListPrice(min)}–${formatListPrice(max)}`);
  } else if (max !== null) {
    labels.push(`≤ ${formatListPrice(max)}`);
  } else if (min !== null) {
    labels.push(`≥ ${formatListPrice(min)}`);
  }
  const listingType = item.filtersJson['listingType'];
  if (typeof listingType === 'string' && listingType) labels.push(listingType);
  const condition = item.filtersJson['condition'];
  if (Array.isArray(condition) && condition.length > 0) labels.push(condition.join(', '));
  else if (typeof condition === 'string' && condition) labels.push(condition);
  return labels;
}

export interface AlertsMobileViewProps {
  readonly alerts: readonly SavedSearchDto[];
  readonly limit: number;
  readonly loading: boolean;
  readonly error: string | null;
  readonly busyId: string | null;
  readonly renamingId: string | null;
  readonly renameDraft: string;
  readonly hrefsFor: (item: SavedSearchDto) => { readonly browse: string; readonly map: string };
  readonly onRetry: () => void;
  readonly onDismissError: () => void;
  readonly onFrequency: (item: SavedSearchDto, frequency: AlertFrequency) => void;
  readonly onTogglePause: (item: SavedSearchDto) => void;
  readonly onRenameStart: (item: SavedSearchDto) => void;
  readonly onRenameDraft: (value: string) => void;
  readonly onRenameCancel: () => void;
  readonly onRenameSave: (item: SavedSearchDto) => void;
  readonly onDelete: (item: SavedSearchDto) => void;
}

/** The app's saved searches screen (`AlertsScreen`), shown at <=900px. */
export function AlertsMobileView({
  alerts,
  limit,
  loading,
  error,
  busyId,
  renamingId,
  renameDraft,
  hrefsFor,
  onRetry,
  onDismissError,
  onFrequency,
  onTogglePause,
  onRenameStart,
  onRenameDraft,
  onRenameCancel,
  onRenameSave,
  onDelete,
}: AlertsMobileViewProps) {
  const { locale, tArb: t } = useWebLocale();
  const [deleting, setDeleting] = useState<SavedSearchDto | null>(null);

  const ratio = Math.min(1, alerts.length / Math.max(1, limit));
  const level = alerts.length >= limit ? 'full' : ratio >= 0.9 ? 'high' : 'normal';
  const loadFailed = alerts.length === 0 && error !== null;
  const renaming = alerts.find((item) => item.id === renamingId) ?? null;

  return (
    <div className="sx-lists-m">
      <MobileBarActions>
        <Link
          className="sx-mobile-bar-btn"
          aria-label={t('alertsSettingsTooltip')}
          href="/me/settings"
        >
          <SxIcon name="tune" size={22} />
        </Link>
      </MobileBarActions>

      {(loading && alerts.length === 0) || loadFailed ? null : (
        <div className="sx-lists-quota" data-level={level}>
          <div>
            <SxIcon name={level === 'normal' ? 'notifications' : 'warning'} size={16} />
            <span>{t('alertsQuotaLabel', { used: alerts.length, limit })}</span>
          </div>
          <div className="sx-lists-quota-bar">
            <span style={{ width: `${ratio * 100}%` }} />
          </div>
          {level === 'full' ? <p>{t('alertsQuotaReached')}</p> : null}
        </div>
      )}

      {loading && alerts.length === 0 ? (
        <div className="sx-lists-state" data-size="tab">
          <span className="sx-lists-spinner" role="status" aria-label={t('statusLoading')} />
        </div>
      ) : loadFailed ? (
        <div className="sx-lists-state" role="alert" data-size="tab">
          <SxIcon name="warning" size={40} color="var(--sx-danger)" />
          <h2 className="sx-lists-state-title">{t('alertsLoadError')}</h2>
          <button type="button" className="sx-lists-btn" onClick={onRetry}>
            {t('alertsRetry')}
          </button>
        </div>
      ) : alerts.length === 0 ? (
        <div className="sx-lists-state" data-size="tall">
          <SxIcon name="notifications" size={48} color="var(--sx-ink-muted)" />
          <h2 className="sx-lists-state-title">{t('alertsEmptyTitle')}</h2>
          <p className="sx-lists-state-text">{t('alertsEmptySubtitle')}</p>
          <Link className="sx-lists-btn" href="/explore">
            {t('alertsExploreMap')}
          </Link>
        </div>
      ) : (
        <ul className="sx-lists-alerts">
          {alerts.map((item) => {
            const mode = MODE_BADGES[item.modeKey] ?? MODE_BADGES.all;
            const hrefs = hrefsFor(item);
            const busy = busyId === item.id;
            const filters = filterLabels(item);
            return (
              <li key={item.id} className="sx-lists-card sx-lists-alert-card">
                <div className="sx-lists-alert-top">
                  <div className="sx-lists-pills">
                    <span className="sx-lists-pill" data-kind="mode">
                      <SxIcon name={mode.icon} size={12} />
                      {t(mode.labelKey)}
                    </span>
                    {item.polygon || item.radiusKm !== null ? (
                      <span className="sx-lists-pill">
                        <SxIcon name={item.polygon ? 'map' : 'radar'} size={12} />
                        {item.polygon
                          ? t('alertsPolygonBadge')
                          : t('alertsRadiusBadge', { radius: item.radiusKm })}
                      </span>
                    ) : null}
                    {item.unreadMatchesCount > 0 ? (
                      <span className="sx-lists-pill" data-kind="good">
                        {t('alertsNewMatches', { count: item.unreadMatchesCount })}
                      </span>
                    ) : null}
                    {item.isPaused ? (
                      <span className="sx-lists-pill">{t('alertsPausedLabel')}</span>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    role="switch"
                    className="sx-lists-switch"
                    aria-checked={!item.isPaused}
                    aria-label={`${t(item.isPaused ? 'meActionResume' : 'meActionPause')}: ${item.name}`}
                    disabled={busy}
                    onClick={() => onTogglePause(item)}
                  >
                    <span />
                  </button>
                </div>

                <Link
                  className="sx-lists-alert-name"
                  data-paused={item.isPaused}
                  href={hrefs.browse}
                >
                  {item.name}
                </Link>

                {filters.length > 0 ? (
                  <div className="sx-lists-filters">
                    {filters.map((label) => (
                      <span key={label}>{label}</span>
                    ))}
                  </div>
                ) : null}

                {item.lastMatchedAt ? (
                  <div className="sx-lists-alert-time">
                    {formatListRelative(item.lastMatchedAt, locale, t)}
                  </div>
                ) : null}

                <div className="sx-lists-chips" role="group" aria-label={item.name}>
                  {FREQUENCY_KEYS.map(([frequency, labelKey]) => {
                    const active = item.alertFrequency === frequency;
                    return (
                      <button
                        key={frequency}
                        type="button"
                        className="sx-lists-chip"
                        aria-pressed={active}
                        disabled={busy || item.isPaused}
                        onClick={() => onFrequency(item, frequency)}
                      >
                        {active ? <SxIcon name="check" size={17} /> : null}
                        {t(labelKey)}
                      </button>
                    );
                  })}
                </div>

                <div className="sx-lists-alert-actions">
                  <Link className="sx-lists-btn" href={hrefs.browse}>
                    <SxIcon name="list_alt" size={17} />
                    {t('alertsViewMatches')}
                  </Link>
                  <Link className="sx-lists-btn" data-kind="outline" href={hrefs.map}>
                    <SxIcon name="map" size={17} />
                    {t('alertsShowOnMap')}
                  </Link>
                  <button
                    type="button"
                    className="sx-lists-icon-btn"
                    aria-label={`${t('alertsRename')}: ${item.name}`}
                    disabled={busy}
                    onClick={() => onRenameStart(item)}
                  >
                    <SxIcon name="edit" size={22} />
                  </button>
                  <button
                    type="button"
                    className="sx-lists-icon-btn"
                    aria-label={`${t('alertsDelete')}: ${item.name}`}
                    disabled={busy}
                    onClick={() => setDeleting(item)}
                  >
                    <SxIcon name="delete" size={22} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {renaming ? (
        <div
          className="sx-lists-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="alert-rename-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) onRenameCancel();
          }}
        >
          <form
            className="sx-lists-dialog-panel"
            onSubmit={(event) => {
              event.preventDefault();
              onRenameSave(renaming);
            }}
          >
            <h2 id="alert-rename-title" className="sx-lists-dialog-title">
              {t('alertsRenameTitle')}
            </h2>
            <label className="sx-lists-field">
              {t('alertsNameFieldLabel')}
              <input
                type="text"
                maxLength={80}
                autoFocus
                value={renameDraft}
                onChange={(event) => onRenameDraft(event.target.value)}
              />
            </label>
            <div className="sx-lists-dialog-actions">
              <button
                type="button"
                className="sx-lists-btn"
                data-kind="text"
                onClick={onRenameCancel}
              >
                {t('alertsCancel')}
              </button>
              <button
                type="submit"
                className="sx-lists-btn"
                disabled={busyId === renaming.id || renameDraft.trim().length === 0}
              >
                {t('alertsSave')}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {deleting ? (
        <div
          className="sx-lists-dialog"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="alert-delete-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) setDeleting(null);
          }}
        >
          <div className="sx-lists-dialog-panel">
            <h2 id="alert-delete-title" className="sx-lists-dialog-title">
              {t('alertsDeleteTitle')}
            </h2>
            <p className="sx-lists-dialog-text">{t('alertsDeleteMessage')}</p>
            <div className="sx-lists-dialog-actions">
              <button
                type="button"
                className="sx-lists-btn"
                data-kind="text"
                onClick={() => setDeleting(null)}
              >
                {t('alertsCancel')}
              </button>
              <button
                type="button"
                className="sx-lists-btn"
                data-kind="danger"
                onClick={() => {
                  onDelete(deleting);
                  setDeleting(null);
                }}
              >
                {t('alertsDelete')}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {error && !loadFailed ? (
        <div className="sx-lists-snack" role="alert">
          <span>{error}</span>
          <button type="button" onClick={onDismissError}>
            {t('actionClose')}
          </button>
        </div>
      ) : null}
    </div>
  );
}
