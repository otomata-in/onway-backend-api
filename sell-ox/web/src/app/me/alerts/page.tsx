'use client';

import type {
  AlertFrequency,
  ModeKey,
  SavedSearchDto,
  UserMeDto,
} from '@sellox/contracts';
import Link from 'next/link';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { useT } from '../../../components/LocaleProvider';
import { SxIcon } from '../../../components/SxIcon';
import {
  ConsumerApiError,
  MODE_THEMES,
  apiFetch,
  readWebSession,
  subscribeWebSession,
  type WebAuthSession,
} from '../../../lib/consumerApi';
import { MobileLoadingState } from '../saved/MobileLoadingState';
import { MobileSignInState } from '../saved/MobileSignInState';
import { AlertsMobileView } from './AlertsMobileView';

interface CorridorCityOption {
  readonly key: string;
  readonly label: string;
  readonly lat: number;
  readonly lng: number;
}

const CORRIDOR_CITIES: readonly CorridorCityOption[] = [
  { key: 'tvm', label: 'Thiruvananthapuram (Kazhakkoottam / Technopark)', lat: 8.5581, lng: 76.8816 },
  { key: 'kochi', label: 'Kochi / Ernakulam (Kakkanad / Edappally)', lat: 10.0099, lng: 76.3616 },
  { key: 'kozhikode', label: 'Kozhikode (Cyberpark / Mavoor Rd)', lat: 11.2588, lng: 75.7865 },
  { key: 'thrissur', label: 'Thrissur (Swaraj Round / Guruvayur)', lat: 10.5276, lng: 76.2144 },
  { key: 'coimbatore', label: 'Coimbatore (RS Puram / Peelamedu)', lat: 11.0168, lng: 76.9558 },
  { key: 'bengaluru', label: 'Bengaluru (Indiranagar / HSR Layout)', lat: 12.9784, lng: 77.6408 },
  { key: 'chennai', label: 'Chennai (Adyar / OMR)', lat: 13.0827, lng: 80.2707 },
  { key: 'hyderabad', label: 'Hyderabad (HITEC City / Gachibowli)', lat: 17.3850, lng: 78.4867 },
  { key: 'mumbai', label: 'Mumbai (Bandra / Andheri)', lat: 19.0760, lng: 72.8777 },
  { key: 'delhi', label: 'Delhi NCR (Connaught Place / Gurugram)', lat: 28.6139, lng: 77.2090 },
  { key: 'kolkata', label: 'Kolkata (Salt Lake / Park Street)', lat: 22.5726, lng: 88.3639 },
];

const MODE_KEYS: readonly ModeKey[] = [
  'all',
  'real_estate',
  'motors',
  'gadgets',
  'appliances',
  'furniture',
  'fashion',
  'hobbies',
  'pets',
  'commercial',
  'free',
];

function savedSearchHrefs(item: SavedSearchDto): { readonly browse: string; readonly map: string } {
  const baseQuery = new URLSearchParams();
  baseQuery.set('mode', item.modeKey);
  if (item.queryText) baseQuery.set('q', item.queryText);

  const mapQuery = new URLSearchParams(baseQuery);
  mapQuery.set('view', 'map');
  if (item.center) {
    mapQuery.set('lat', String(item.center.lat));
    mapQuery.set('lng', String(item.center.lng));
  }
  if (item.radiusKm !== null) {
    mapQuery.set('radiusKm', String(item.radiusKm));
  }
  return {
    browse: `/explore?${baseQuery.toString()}`,
    map: `/explore?${mapQuery.toString()}`,
  };
}

const FREQUENCIES: readonly AlertFrequency[] = ['INSTANT', 'DAILY', 'WEEKLY', 'OFF'];

export default function SavedSearchesAlertsPage() {
  const t = useT();
  const [session, setSession] = useState<WebAuthSession | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [alerts, setAlerts] = useState<SavedSearchDto[]>([]);
  const [savedSearchLimit, setSavedSearchLimit] = useState<number>(25);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Create form state
  const [name, setName] = useState('');
  const [modeKey, setModeKey] = useState<ModeKey>('real_estate');
  const [queryText, setQueryText] = useState('');
  const [cityKey, setCityKey] = useState<string>('bengaluru');
  const [radiusKm, setRadiusKm] = useState<number>(10);
  const [alertFrequency, setAlertFrequency] = useState<AlertFrequency>('INSTANT');
  const [creating, setCreating] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Inline rename state
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState<string>('');

  useEffect(() => {
    setSession(readWebSession());
    setHydrated(true);
    return subscribeWebSession(() => {
      setSession(readWebSession());
    });
  }, []);

  const loadAlerts = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [data, meRes] = await Promise.all([
        apiFetch<SavedSearchDto[]>('/v1/saved-searches'),
        apiFetch<UserMeDto>('/v1/me').catch(() => null),
      ]);
      setAlerts(Array.isArray(data) ? data : []);
      if (meRes?.quotas?.savedSearchesLimit) {
        setSavedSearchLimit(meRes.quotas.savedSearchesLimit);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : t('alertsLoadError'),
      );
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    if (session) {
      void loadAlerts();
    }
  }, [session, loadAlerts]);

  const handleCreateAlert = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    const city = CORRIDOR_CITIES.find((c) => c.key === cityKey) ?? CORRIDOR_CITIES[0]!;
    const trimmedQuery = queryText.trim();
    const resolvedName =
      name.trim() ||
      `${MODE_THEMES[modeKey].label}${trimmedQuery ? `: ${trimmedQuery}` : ''} (${radiusKm} km)`;

    setCreating(true);
    try {
      const created = await apiFetch<SavedSearchDto>('/v1/saved-searches', {
        method: 'POST',
        body: {
          name: resolvedName.slice(0, 80),
          modeKey,
          queryText: trimmedQuery.length > 0 ? trimmedQuery : null,
          filtersJson: {},
          center: { lat: city.lat, lng: city.lng },
          radiusKm,
          alertFrequency,
        },
      });
      setAlerts((prev) => [created, ...prev]);
      setFormOpen(false);
      setName('');
      setQueryText('');
      setSuccessMsg(`Created alert "${created.name}" (${created.alertFrequency}).`);
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : 'Could not create saved search alert.',
      );
    } finally {
      setCreating(false);
    }
  };

  const handleChangeFrequency = async (
    item: SavedSearchDto,
    nextFreq: AlertFrequency,
  ) => {
    if (item.alertFrequency === nextFreq) {
      return;
    }
    setBusyId(item.id);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const updated = await apiFetch<SavedSearchDto>(`/v1/saved-searches/${item.id}`, {
        method: 'PATCH',
        body: {
          alertFrequency: nextFreq,
        },
      });
      setAlerts((prev) => prev.map((a) => (a.id === item.id ? updated : a)));
      setSuccessMsg(`Updated "${updated.name}" frequency to ${updated.alertFrequency}.`);
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : t('alertsUpdateError'),
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleTogglePause = async (item: SavedSearchDto) => {
    const nextPaused = !item.isPaused;
    setBusyId(item.id);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const updated = await apiFetch<SavedSearchDto>(`/v1/saved-searches/${item.id}`, {
        method: 'PATCH',
        body: {
          isPaused: nextPaused,
        },
      });
      setAlerts((prev) => prev.map((a) => (a.id === item.id ? updated : a)));
      setSuccessMsg(
        nextPaused
          ? `Paused alert "${updated.name}".`
          : `Resumed alert "${updated.name}".`,
      );
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : t('alertsUpdateError'),
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveRename = async (item: SavedSearchDto) => {
    const trimmed = renameDraft.trim().slice(0, 80);
    if (!trimmed || trimmed === item.name) {
      setRenamingId(null);
      return;
    }
    setBusyId(item.id);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const updated = await apiFetch<SavedSearchDto>(`/v1/saved-searches/${item.id}`, {
        method: 'PATCH',
        body: { name: trimmed },
      });
      setAlerts((prev) => prev.map((a) => (a.id === item.id ? updated : a)));
      setRenamingId(null);
      setSuccessMsg(`Renamed alert to "${updated.name}".`);
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError ? err.message : t('alertsUpdateError'),
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: SavedSearchDto) => {
    setBusyId(item.id);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await apiFetch(`/v1/saved-searches/${item.id}`, { method: 'DELETE' });
      setAlerts((prev) => prev.filter((a) => a.id !== item.id));
      setSuccessMsg(`Deleted saved search "${item.name}".`);
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError ? err.message : 'Could not delete saved search.',
      );
    } finally {
      setBusyId(null);
    }
  };

  if (!hydrated) {
    return (
      <>
        <MobileLoadingState />
        <div className="sx-desktop-only" style={{ padding: '32px', color: 'var(--sx-ink-secondary)', fontSize: '15px' }}>
          {t('statusLoading')}
        </div>
      </>
    );
  }

  if (!session) {
    return (
      <>
      <MobileSignInState icon="notifications" text={t('alertsEmptySubtitle')} from="/me/alerts" />
      <section
        className="sx-desktop-only"
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '32px',
          textAlign: 'center',
        }}
      >
        <h1 style={{ margin: '0 0 8px', fontSize: '24px', fontWeight: 800, color: 'var(--sx-ink)' }}>
          Sign in to manage Saved Searches &amp; Alerts
        </h1>
        <p style={{ margin: '0 0 20px', color: 'var(--sx-ink-secondary)', fontSize: '14.5px' }}>
          Receive instant, daily, or weekly digest notifications whenever new matching listings appear within your radius.
        </p>
        <Link
          href="/login"
          style={{
            display: 'inline-flex',
            padding: '10px 20px',
            borderRadius: '10px',
            backgroundColor: 'var(--sx-brand)',
            color: '#FFFFFF',
            fontWeight: 700,
            textDecoration: 'none',
          }}
        >
          {t('actionSignIn')}
        </Link>
      </section>
      </>
    );
  }

  const frequencyLabel = (freq: AlertFrequency): string => {
    switch (freq) {
      case 'INSTANT':
        return t('alertsFrequencyInstant');
      case 'DAILY':
        return t('alertsFrequencyDaily');
      case 'WEEKLY':
        return t('alertsFrequencyWeekly');
      case 'OFF':
        return t('alertsFrequencyOff');
      default:
        return t('alertsFrequencyUnknown');
    }
  };

  const quotaPct = Math.min(
    100,
    Math.round((alerts.length / Math.max(1, savedSearchLimit)) * 100),
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      <AlertsMobileView
        alerts={alerts}
        limit={savedSearchLimit}
        loading={loading}
        error={errorMsg}
        busyId={busyId}
        renamingId={renamingId}
        renameDraft={renameDraft}
        hrefsFor={savedSearchHrefs}
        onRetry={() => void loadAlerts()}
        onDismissError={() => setErrorMsg(null)}
        onFrequency={(item, frequency) => void handleChangeFrequency(item, frequency)}
        onTogglePause={(item) => void handleTogglePause(item)}
        onRenameStart={(item) => {
          setRenamingId(item.id);
          setRenameDraft(item.name);
        }}
        onRenameDraft={setRenameDraft}
        onRenameCancel={() => setRenamingId(null)}
        onRenameSave={(item) => void handleSaveRename(item)}
        onDelete={(item) => void handleDelete(item)}
      />

      <header
        className="sx-desktop-only"
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '22px 24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '14px',
          }}
        >
          <div>
            <div style={{ fontSize: '13px', marginBottom: '4px' }}>
              <Link href="/me" style={{ color: 'var(--sx-brand)', textDecoration: 'none', fontWeight: 700 }}>
                ← Account &amp; Seller Dashboard
              </Link>
            </div>
            <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 800, color: 'var(--sx-ink)' }}>
              {t('alertsTitle')} ({alerts.length})
            </h1>
            <p style={{ margin: '4px 0 0', color: 'var(--sx-ink-secondary)', fontSize: '14px' }}>
              Geo-fenced alerts across India — Bengaluru, Mumbai, Delhi NCR, Hyderabad, Chennai, Kochi &amp; more.
            </p>
          </div>

          <Link
            href="/me/saved"
            style={{
              padding: '9px 14px',
              borderRadius: '8px',
              border: '1px solid var(--sx-border)',
              backgroundColor: 'var(--sx-surface-subtle)',
              color: 'var(--sx-ink)',
              fontSize: '13.5px',
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            View Watchlist →
          </Link>
        </div>

        {/* Quota Progress Bar */}
        <div
          style={{
            padding: '12px 14px',
            borderRadius: '12px',
            backgroundColor: 'var(--sx-surface-subtle)',
            border: '1px solid var(--sx-border-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '12.5px',
              fontWeight: 700,
              color: 'var(--sx-ink-secondary)',
            }}
          >
            <span>{t('alertsSettingsTooltip')}</span>
            <span>
              {alerts.length >= savedSearchLimit
                ? t('alertsQuotaReached')
                : `${t('alertsQuotaLabel', { used: alerts.length, limit: savedSearchLimit })} (${quotaPct}%)`}
            </span>
          </div>
          <div
            style={{
              height: '8px',
              borderRadius: '999px',
              backgroundColor: 'var(--sx-surface-elevated)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${quotaPct}%`,
                height: '100%',
                borderRadius: '999px',
                backgroundColor:
                  quotaPct >= 90 ? 'var(--sx-danger)' : 'var(--sx-brand)',
                transition: 'width 0.25s ease',
              }}
            />
          </div>
        </div>
      </header>

      {errorMsg && (
        <div
          className="sx-desktop-only"
          role="alert"
          style={{
            backgroundColor: 'var(--sx-danger-soft)',
            border: '1px solid var(--sx-danger)',
            color: 'var(--sx-danger)',
            borderRadius: '12px',
            padding: '12px 16px',
            fontSize: '14px',
            fontWeight: 600,
          }}
        >
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div
          className="sx-desktop-only"
          role="status"
          style={{
            backgroundColor: 'rgba(16, 185, 129, 0.12)',
            border: '1px solid var(--sx-success)',
            color: 'var(--sx-success)',
            borderRadius: '12px',
            padding: '12px 16px',
            fontSize: '14px',
            fontWeight: 600,
          }}
        >
          {successMsg}
        </div>
      )}

      {/* Create Saved Search Alert Form */}
      <section
        className="sx-lists-create"
        data-open={formOpen}
        aria-labelledby="create-alert-heading"
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '22px 24px',
        }}
      >
        <button
          type="button"
          className="sx-lists-create-toggle"
          aria-expanded={formOpen}
          onClick={() => setFormOpen((open) => !open)}
        >
          Create New Search Alert
          <SxIcon name="chevron_down" size={20} />
        </button>
        <h2
          className="sx-desktop-only"
          id="create-alert-heading"
          style={{ margin: '0 0 14px', fontSize: '18px', fontWeight: 800, color: 'var(--sx-ink)' }}
        >
          Create New Search Alert
        </h2>
        <form
          onSubmit={(e) => void handleCreateAlert(e)}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: '14px',
            alignItems: 'end',
          }}
        >
          <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '13px', fontWeight: 700, color: 'var(--sx-ink)' }}>
            {t('alertsNameFieldLabel')}
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Bengaluru Residential Plots"
              maxLength={80}
              style={{
                padding: '9px 11px',
                borderRadius: '8px',
                border: '1px solid var(--sx-border)',
                backgroundColor: 'var(--sx-surface-subtle)',
                color: 'var(--sx-ink)',
                fontSize: '14px',
              }}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '13px', fontWeight: 700, color: 'var(--sx-ink)' }}>
            Marketplace Mode
            <select
              value={modeKey}
              onChange={(e) => setModeKey(e.target.value as ModeKey)}
              style={{
                padding: '9px 11px',
                borderRadius: '8px',
                border: '1px solid var(--sx-border)',
                fontSize: '14px',
                backgroundColor: 'var(--sx-surface-subtle)',
                color: 'var(--sx-ink)',
              }}
            >
              {MODE_KEYS.map((key) => (
                <option key={key} value={key}>
                  {MODE_THEMES[key].label}
                </option>
              ))}
            </select>
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '13px', fontWeight: 700, color: 'var(--sx-ink)' }}>
            Keywords / Query
            <input
              type="text"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="e.g. 5 cent plot, Swift automatic"
              maxLength={200}
              style={{
                padding: '9px 11px',
                borderRadius: '8px',
                border: '1px solid var(--sx-border)',
                backgroundColor: 'var(--sx-surface-subtle)',
                color: 'var(--sx-ink)',
                fontSize: '14px',
              }}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '13px', fontWeight: 700, color: 'var(--sx-ink)' }}>
            City / Locality Center
            <select
              value={cityKey}
              onChange={(e) => setCityKey(e.target.value)}
              style={{
                padding: '9px 11px',
                borderRadius: '8px',
                border: '1px solid var(--sx-border)',
                fontSize: '14px',
                backgroundColor: 'var(--sx-surface-subtle)',
                color: 'var(--sx-ink)',
              }}
            >
              {CORRIDOR_CITIES.map((city) => (
                <option key={city.key} value={city.key}>
                  {city.label}
                </option>
              ))}
            </select>
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '13px', fontWeight: 700, color: 'var(--sx-ink)' }}>
            {t('alertsRadiusBadge', { radius: radiusKm })}
            <input
              type="number"
              min={1}
              max={100}
              value={radiusKm}
              onChange={(e) =>
                setRadiusKm(Math.min(100, Math.max(1, Number(e.target.value) || 5)))
              }
              style={{
                padding: '9px 11px',
                borderRadius: '8px',
                border: '1px solid var(--sx-border)',
                backgroundColor: 'var(--sx-surface-subtle)',
                color: 'var(--sx-ink)',
                fontSize: '14px',
              }}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '13px', fontWeight: 700, color: 'var(--sx-ink)' }}>
            Alert Frequency
            <select
              value={alertFrequency}
              onChange={(e) => setAlertFrequency(e.target.value as AlertFrequency)}
              style={{
                padding: '9px 11px',
                borderRadius: '8px',
                border: '1px solid var(--sx-border)',
                fontSize: '14px',
                backgroundColor: 'var(--sx-surface-subtle)',
                color: 'var(--sx-ink)',
              }}
            >
              <option value="INSTANT">
                {t('alertsFrequencyInstant')} — {t('alertsFrequencyInstantDesc')}
              </option>
              <option value="DAILY">
                {t('alertsFrequencyDaily')} — {t('alertsFrequencyDailyDesc')}
              </option>
              <option value="WEEKLY">
                {t('alertsFrequencyWeekly')} — {t('alertsFrequencyWeeklyDesc')}
              </option>
              <option value="OFF">
                {t('alertsFrequencyOff')} — {t('alertsFrequencyOffDesc')}
              </option>
            </select>
          </label>

          <button
            type="submit"
            disabled={creating}
            style={{
              padding: '10px 18px',
              borderRadius: '9px',
              border: 'none',
              backgroundColor: 'var(--sx-brand)',
              color: '#FFFFFF',
              fontSize: '14px',
              fontWeight: 800,
              cursor: creating ? 'not-allowed' : 'pointer',
            }}
          >
            {creating ? t('statusLoading') : `+ ${t('alertsSave')}`}
          </button>
        </form>
      </section>

      {/* Existing Saved Searches List */}
      <section
        className="sx-desktop-only"
        aria-labelledby="saved-alerts-list-heading"
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '22px 24px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '14px',
            gap: '12px',
          }}
        >
          <h2
            id="saved-alerts-list-heading"
            style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: 'var(--sx-ink)' }}
          >
            Active &amp; Saved Alerts
          </h2>
          <button
            type="button"
            onClick={() => void loadAlerts()}
            disabled={loading}
            style={{
              padding: '7px 12px',
              borderRadius: '8px',
              border: '1px solid var(--sx-border)',
              backgroundColor: 'var(--sx-surface-subtle)',
              color: 'var(--sx-ink)',
              fontSize: '13px',
              fontWeight: 600,
              cursor: loading ? 'not-allowed' : 'pointer',
            }}
          >
            {loading ? t('statusLoading') : t('agentActionsRefresh')}
          </button>
        </div>

        {loading && alerts.length === 0 ? (
          <div style={{ padding: '24px', textAlign: 'center', color: 'var(--sx-ink-secondary)' }}>
            {t('statusLoading')}
          </div>
        ) : alerts.length === 0 ? (
          <div
            style={{
              padding: '28px',
              textAlign: 'center',
              backgroundColor: 'var(--sx-surface-subtle)',
              borderRadius: '12px',
              color: 'var(--sx-ink-secondary)',
              fontSize: '14px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            <strong style={{ color: 'var(--sx-ink)', fontSize: '15.5px' }}>
              {t('alertsEmptyTitle')}
            </strong>
            <span>{t('alertsEmptySubtitle')}</span>
            <Link
              href="/explore"
              style={{
                display: 'inline-flex',
                padding: '8px 14px',
                borderRadius: '8px',
                backgroundColor: 'var(--sx-brand)',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: '13px',
                textDecoration: 'none',
              }}
            >
              {t('alertsExploreMap')}
            </Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {alerts.map((item) => {
              const theme = MODE_THEMES[item.modeKey] ?? MODE_THEMES.all;
              const isBusy = busyId === item.id;
              const isRenaming = renamingId === item.id;

              const { browse: browseHref, map: mapHref } = savedSearchHrefs(item);

              return (
                <article
                  key={item.id}
                  style={{
                    border: '1px solid var(--sx-border)',
                    borderRadius: '12px',
                    padding: '16px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '14px',
                    backgroundColor:
                      item.isPaused || item.alertFrequency === 'OFF'
                        ? 'var(--sx-surface-subtle)'
                        : 'var(--sx-surface)',
                    opacity: item.isPaused ? 0.8 : 1,
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', minWidth: '240px', flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span
                        style={{
                          padding: '2px 9px',
                          borderRadius: '999px',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          backgroundColor: theme.softBg,
                          color: theme.accent,
                          border: `1px solid ${theme.border}`,
                        }}
                      >
                        {theme.label}
                      </span>

                      {isRenaming ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            void handleSaveRename(item);
                          }}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}
                        >
                          <input
                            type="text"
                            maxLength={80}
                            autoFocus
                            value={renameDraft}
                            onChange={(e) => setRenameDraft(e.target.value)}
                            style={{
                              padding: '4px 9px',
                              borderRadius: '7px',
                              border: '1px solid var(--sx-brand)',
                              backgroundColor: 'var(--sx-surface)',
                              color: 'var(--sx-ink)',
                              fontSize: '14px',
                              fontWeight: 700,
                            }}
                          />
                          <button
                            type="submit"
                            disabled={isBusy}
                            style={{
                              padding: '4px 10px',
                              borderRadius: '7px',
                              border: 'none',
                              backgroundColor: 'var(--sx-brand)',
                              color: '#FFFFFF',
                              fontSize: '12px',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            {t('alertsSave')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setRenamingId(null)}
                            style={{
                              padding: '4px 9px',
                              borderRadius: '7px',
                              border: '1px solid var(--sx-border)',
                              backgroundColor: 'var(--sx-surface)',
                              color: 'var(--sx-ink-secondary)',
                              fontSize: '12px',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            {t('alertsCancel')}
                          </button>
                        </form>
                      ) : (
                        <>
                          <strong style={{ fontSize: '16px', color: 'var(--sx-ink)' }}>
                            {item.name}
                          </strong>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              setRenamingId(item.id);
                              setRenameDraft(item.name);
                            }}
                            style={{
                              padding: '2px 7px',
                              borderRadius: '6px',
                              border: '1px solid var(--sx-border)',
                              backgroundColor: 'var(--sx-surface-elevated)',
                              color: 'var(--sx-ink-secondary)',
                              fontSize: '11px',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            {t('alertsRename')}
                          </button>
                        </>
                      )}

                      {item.isPaused && (
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: '999px',
                            backgroundColor: 'rgba(217, 119, 6, 0.16)',
                            color: 'var(--sx-warning)',
                            fontSize: '11px',
                            fontWeight: 800,
                          }}
                        >
                          {t('alertsPausedLabel')}
                        </span>
                      )}

                      {item.unreadMatchesCount > 0 && (
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: '999px',
                            backgroundColor: 'var(--sx-brand-soft)',
                            color: 'var(--sx-brand)',
                            fontSize: '11.5px',
                            fontWeight: 800,
                          }}
                        >
                          {t('alertsNewMatches', { count: item.unreadMatchesCount })}
                        </span>
                      )}
                    </div>

                    <div style={{ fontSize: '13px', color: 'var(--sx-ink-secondary)' }}>
                      Query:{' '}
                      <strong>
                        {item.queryText && item.queryText.length > 0
                          ? `"${item.queryText}"`
                          : 'Any listing in mode'}
                      </strong>
                      {item.radiusKm !== null && ` · ${t('alertsRadiusBadge', { radius: item.radiusKm })}`}
                      {item.center &&
                        ` · Center (${item.center.lat.toFixed(3)}, ${item.center.lng.toFixed(3)})`}
                    </div>

                    <div style={{ fontSize: '12px', color: 'var(--sx-ink-muted)' }}>
                      Created {new Date(item.createdAt).toLocaleDateString('en-IN')}
                      {item.lastMatchedAt &&
                        ` · Last matched ${new Date(item.lastMatchedAt).toLocaleString('en-IN')}`}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    {/* Frequency Segmented Control (INSTANT | DAILY | WEEKLY | OFF) */}
                    <div
                      role="group"
                      aria-label={`Alert frequency for ${item.name}`}
                      style={{
                        display: 'inline-flex',
                        borderRadius: '8px',
                        border: '1px solid var(--sx-border)',
                        overflow: 'hidden',
                      }}
                    >
                      {FREQUENCIES.map((freq) => {
                        const active = item.alertFrequency === freq;
                        return (
                          <button
                            key={freq}
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleChangeFrequency(item, freq)}
                            style={{
                              padding: '7px 10px',
                              border: 'none',
                              borderRight: freq !== 'OFF' ? '1px solid var(--sx-border)' : 'none',
                              fontSize: '11.5px',
                              fontWeight: 700,
                              cursor: isBusy ? 'not-allowed' : 'pointer',
                              backgroundColor: active
                                ? freq === 'OFF'
                                  ? '#475569'
                                  : 'var(--sx-brand)'
                                : 'var(--sx-surface)',
                              color: active ? '#FFFFFF' : 'var(--sx-ink-secondary)',
                            }}
                          >
                            {frequencyLabel(freq)}
                          </button>
                        );
                      })}
                    </div>

                    {/* Independent Pause / Resume Toggle */}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleTogglePause(item)}
                      style={{
                        padding: '7px 12px',
                        borderRadius: '8px',
                        border: '1px solid var(--sx-border)',
                        backgroundColor: item.isPaused
                          ? 'rgba(16, 185, 129, 0.14)'
                          : 'var(--sx-surface-subtle)',
                        color: item.isPaused
                          ? 'var(--sx-success)'
                          : 'var(--sx-ink-secondary)',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        cursor: isBusy ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {item.isPaused ? t('meActionResume') : t('meActionPause')}
                    </button>

                    {/* Split Browse Matches & Show on Map Links */}
                    <Link
                      href={browseHref}
                      style={{
                        padding: '7px 12px',
                        borderRadius: '8px',
                        border: '1px solid var(--sx-brand-border)',
                        backgroundColor: 'var(--sx-brand-soft)',
                        color: 'var(--sx-brand)',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        textDecoration: 'none',
                      }}
                    >
                      {t('alertsViewMatches')}
                    </Link>

                    <Link
                      href={mapHref}
                      style={{
                        padding: '7px 12px',
                        borderRadius: '8px',
                        border: '1px solid var(--sx-border)',
                        backgroundColor: 'var(--sx-surface-elevated)',
                        color: 'var(--sx-ink)',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        textDecoration: 'none',
                      }}
                    >
                      {t('alertsShowOnMap')}
                    </Link>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleDelete(item)}
                      style={{
                        padding: '7px 12px',
                        borderRadius: '8px',
                        border: '1px solid var(--sx-danger)',
                        backgroundColor: 'var(--sx-danger-soft)',
                        color: 'var(--sx-danger)',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        cursor: isBusy ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {t('alertsDelete')}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
