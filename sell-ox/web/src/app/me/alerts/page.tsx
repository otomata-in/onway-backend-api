'use client';

import type { AlertFrequency, ModeKey, SavedSearchDto } from '@sellox/contracts';
import Link from 'next/link';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import {
  ConsumerApiError,
  MODE_THEMES,
  apiFetch,
  readWebSession,
  subscribeWebSession,
  type WebAuthSession,
} from '../../../lib/consumerApi';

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

const FREQUENCIES: readonly AlertFrequency[] = ['INSTANT', 'DAILY', 'OFF'];

export default function SavedSearchesAlertsPage() {
  const [session, setSession] = useState<WebAuthSession | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [alerts, setAlerts] = useState<SavedSearchDto[]>([]);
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
  const [busyId, setBusyId] = useState<string | null>(null);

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
      const data = await apiFetch<SavedSearchDto[]>('/v1/saved-searches');
      setAlerts(Array.isArray(data) ? data : []);
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : 'Failed to load saved search alerts.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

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
          isPaused: nextFreq === 'OFF',
        },
      });
      setAlerts((prev) => prev.map((a) => (a.id === item.id ? updated : a)));
      setSuccessMsg(`Updated "${updated.name}" frequency to ${updated.alertFrequency}.`);
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : 'Could not update alert frequency.',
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
      <div style={{ padding: '32px', color: '#475569', fontSize: '15px' }}>
        Loading saved searches…
      </div>
    );
  }

  if (!session) {
    return (
      <section
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #CBD5E1',
          borderRadius: '16px',
          padding: '32px',
          textAlign: 'center',
        }}
      >
        <h1 style={{ margin: '0 0 8px', fontSize: '24px', fontWeight: 800 }}>
          Sign in to manage Saved Searches &amp; Alerts
        </h1>
        <p style={{ margin: '0 0 20px', color: '#475569', fontSize: '14.5px' }}>
          Receive instant or daily digest notifications whenever new matching listings appear within your radius.
        </p>
        <Link
          href="/login"
          style={{
            display: 'inline-flex',
            padding: '10px 20px',
            borderRadius: '10px',
            backgroundColor: '#7459D9',
            color: '#FFFFFF',
            fontWeight: 700,
            textDecoration: 'none',
          }}
        >
          Sign In
        </Link>
      </section>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      <header
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #CBD5E1',
          borderRadius: '16px',
          padding: '22px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
        }}
      >
        <div>
          <div style={{ fontSize: '13px', marginBottom: '4px' }}>
            <Link href="/me" style={{ color: '#5B3FC0', textDecoration: 'none', fontWeight: 600 }}>
              ← Account &amp; Seller Dashboard
            </Link>
          </div>
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 800 }}>
            Saved Searches &amp; Alerts ({alerts.length})
          </h1>
          <p style={{ margin: '4px 0 0', color: '#475569', fontSize: '14px' }}>
            Geo-fenced alerts across India — Bengaluru, Mumbai, Delhi NCR, Hyderabad, Chennai, Kochi &amp; more (25 Free / 100 Pro).
          </p>
        </div>

        <Link
          href="/me/saved"
          style={{
            padding: '9px 14px',
            borderRadius: '8px',
            border: '1px solid #CBD5E1',
            backgroundColor: '#F8FAFC',
            color: '#0F172A',
            fontSize: '13.5px',
            fontWeight: 700,
            textDecoration: 'none',
          }}
        >
          View Watchlist →
        </Link>
      </header>

      {errorMsg && (
        <div
          role="alert"
          style={{
            backgroundColor: '#FEF2F2',
            border: '1px solid #FCA5A5',
            color: '#991B1B',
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
          role="status"
          style={{
            backgroundColor: '#ECFDF5',
            border: '1px solid #6EE7B7',
            color: '#065F46',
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
        aria-labelledby="create-alert-heading"
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #CBD5E1',
          borderRadius: '16px',
          padding: '22px 24px',
        }}
      >
        <h2
          id="create-alert-heading"
          style={{ margin: '0 0 14px', fontSize: '18px', fontWeight: 800 }}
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
          <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '13px', fontWeight: 700 }}>
            Alert Label (optional)
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Bengaluru Residential Plots"
              maxLength={80}
              style={{
                padding: '9px 11px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                fontSize: '14px',
              }}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '13px', fontWeight: 700 }}>
            Marketplace Mode
            <select
              value={modeKey}
              onChange={(e) => setModeKey(e.target.value as ModeKey)}
              style={{
                padding: '9px 11px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                fontSize: '14px',
                backgroundColor: '#FFFFFF',
              }}
            >
              {MODE_KEYS.map((key) => (
                <option key={key} value={key}>
                  {MODE_THEMES[key].label}
                </option>
              ))}
            </select>
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '13px', fontWeight: 700 }}>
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
                border: '1px solid #CBD5E1',
                fontSize: '14px',
              }}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '13px', fontWeight: 700 }}>
            City / Locality Center
            <select
              value={cityKey}
              onChange={(e) => setCityKey(e.target.value)}
              style={{
                padding: '9px 11px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                fontSize: '14px',
                backgroundColor: '#FFFFFF',
              }}
            >
              {CORRIDOR_CITIES.map((city) => (
                <option key={city.key} value={city.key}>
                  {city.label}
                </option>
              ))}
            </select>
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '13px', fontWeight: 700 }}>
            Radius ({radiusKm} km)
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
                border: '1px solid #CBD5E1',
                fontSize: '14px',
              }}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '13px', fontWeight: 700 }}>
            Alert Frequency
            <select
              value={alertFrequency}
              onChange={(e) => setAlertFrequency(e.target.value as AlertFrequency)}
              style={{
                padding: '9px 11px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                fontSize: '14px',
                backgroundColor: '#FFFFFF',
              }}
            >
              <option value="INSTANT">INSTANT (Real-time push)</option>
              <option value="DAILY">DAILY (Morning digest)</option>
              <option value="OFF">OFF (Saved filter only)</option>
            </select>
          </label>

          <button
            type="submit"
            disabled={creating}
            style={{
              padding: '10px 18px',
              borderRadius: '9px',
              border: 'none',
              backgroundColor: '#7459D9',
              color: '#FFFFFF',
              fontSize: '14px',
              fontWeight: 800,
              cursor: creating ? 'not-allowed' : 'pointer',
            }}
          >
            {creating ? 'Saving Alert…' : '+ Create Alert'}
          </button>
        </form>
      </section>

      {/* Existing Saved Searches List */}
      <section
        aria-labelledby="saved-alerts-list-heading"
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #CBD5E1',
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
            style={{ margin: 0, fontSize: '18px', fontWeight: 800 }}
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
              border: '1px solid #CBD5E1',
              backgroundColor: '#F8FAFC',
              fontSize: '13px',
              fontWeight: 600,
              cursor: loading ? 'not-allowed' : 'pointer',
            }}
          >
            {loading ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>

        {loading && alerts.length === 0 ? (
          <div style={{ padding: '24px', textAlign: 'center', color: '#475569' }}>
            Loading saved searches…
          </div>
        ) : alerts.length === 0 ? (
          <div
            style={{
              padding: '28px',
              textAlign: 'center',
              backgroundColor: '#F8FAFC',
              borderRadius: '12px',
              color: '#475569',
              fontSize: '14px',
            }}
          >
            No saved searches yet. Use the form above to create your first hyperlocal alert!
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {alerts.map((item) => {
              const theme = MODE_THEMES[item.modeKey] ?? MODE_THEMES.all;
              const isBusy = busyId === item.id;
              return (
                <article
                  key={item.id}
                  style={{
                    border: '1px solid #CBD5E1',
                    borderRadius: '12px',
                    padding: '16px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '14px',
                    backgroundColor: item.alertFrequency === 'OFF' ? '#F8FAFC' : '#FFFFFF',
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
                      <strong style={{ fontSize: '16px', color: '#0F172A' }}>
                        {item.name}
                      </strong>
                      {item.unreadMatchesCount > 0 && (
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: '999px',
                            backgroundColor: '#EDE7FF',
                            color: '#5B3FC0',
                            fontSize: '11.5px',
                            fontWeight: 800,
                          }}
                        >
                          {item.unreadMatchesCount} new
                        </span>
                      )}
                    </div>

                    <div style={{ fontSize: '13px', color: '#475569' }}>
                      Query:{' '}
                      <strong>{item.queryText && item.queryText.length > 0 ? `"${item.queryText}"` : 'Any listing in mode'}</strong>
                      {item.radiusKm !== null && ` · Radius: ${item.radiusKm} km`}
                      {item.center &&
                        ` · Center (${item.center.lat.toFixed(3)}, ${item.center.lng.toFixed(3)})`}
                    </div>

                    <div style={{ fontSize: '12px', color: '#64748B' }}>
                      Created {new Date(item.createdAt).toLocaleDateString('en-IN')}
                      {item.lastMatchedAt &&
                        ` · Last matched ${new Date(item.lastMatchedAt).toLocaleString('en-IN')}`}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <div
                      role="group"
                      aria-label={`Alert frequency for ${item.name}`}
                      style={{
                        display: 'inline-flex',
                        borderRadius: '8px',
                        border: '1px solid #CBD5E1',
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
                              padding: '7px 11px',
                              border: 'none',
                              borderRight: freq !== 'OFF' ? '1px solid #CBD5E1' : 'none',
                              fontSize: '12px',
                              fontWeight: 700,
                              cursor: isBusy ? 'not-allowed' : 'pointer',
                              backgroundColor: active
                                ? freq === 'OFF'
                                  ? '#475569'
                                  : '#7459D9'
                                : '#FFFFFF',
                              color: active ? '#FFFFFF' : '#334155',
                            }}
                          >
                            {freq}
                          </button>
                        );
                      })}
                    </div>

                    <Link
                      href={`/explore?mode=${encodeURIComponent(item.modeKey)}${
                        item.queryText ? `&q=${encodeURIComponent(item.queryText)}` : ''
                      }`}
                      style={{
                        padding: '7px 12px',
                        borderRadius: '8px',
                        border: '1px solid #C4B5FD',
                        backgroundColor: '#F3EFFF',
                        color: '#5B3FC0',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        textDecoration: 'none',
                      }}
                    >
                      Run Search
                    </Link>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleDelete(item)}
                      style={{
                        padding: '7px 12px',
                        borderRadius: '8px',
                        border: '1px solid #FCA5A5',
                        backgroundColor: '#FEF2F2',
                        color: '#B91C1C',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        cursor: isBusy ? 'not-allowed' : 'pointer',
                      }}
                    >
                      Delete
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
