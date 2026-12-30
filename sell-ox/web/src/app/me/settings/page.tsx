'use client';

import type { BlockUserDto, Language, LocationPrecision, UserMeDto } from '@sellox/contracts';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import {
  ConsumerApiError,
  apiFetch,
  readWebSession,
  subscribeWebSession,
  writeWebSession,
  type WebAuthSession,
} from '../../../lib/consumerApi';
import {
  SUPPORTED_WEB_LOCALES,
  WEB_LOCALE_METADATA,
  type SupportedWebLocale,
} from '../../../lib/seoMetadata';
import { useWebLocale } from '../../../components/LocaleProvider';

type ThemeChoice = 'light' | 'dark' | 'system';

const THEME_STORAGE_KEY = 'sellox_theme';
const THEME_SYNC_EVENT = 'sellox:theme-updated';
const LANG_STORAGE_KEY = 'sellox_preferred_lang';

const NOTIFICATION_CHANNELS: readonly {
  readonly key: string;
  readonly label: string;
  readonly description: string;
}[] = [
  {
    key: 'newMessages',
    label: 'Chat & Messages',
    description: 'Instant alerts when buyers or sellers reply to your conversations.',
  },
  {
    key: 'offers',
    label: 'Offers & Counter-Offers',
    description: 'Notifications when someone submits, accepts, or counters an offer.',
  },
  {
    key: 'priceDrops',
    label: 'Watchlist Price Drops',
    description: 'Alerts when a seller lowers the asking price on a saved listing.',
  },
  {
    key: 'savedSearchAlerts',
    label: 'Saved Search Matches',
    description: 'Geo-fenced alerts matching your saved keywords and radius.',
  },
  {
    key: 'visitReminders',
    label: 'Visit & Inspection Reminders',
    description: 'Scheduled meeting confirmations and reminders.',
  },
  {
    key: 'marketing',
    label: 'Product Updates & Tips',
    description: 'Occasional marketplace tips, referral milestones, and feature news.',
  },
];

function applyThemeChoice(choice: ThemeChoice): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }
  let resolved: 'light' | 'dark' = 'light';
  try {
    if (choice === 'system') {
      window.localStorage.removeItem(THEME_STORAGE_KEY);
      const prefersDark =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      resolved = prefersDark ? 'dark' : 'light';
      document.documentElement.dataset.theme = resolved;
    } else {
      window.localStorage.setItem(THEME_STORAGE_KEY, choice);
      resolved = choice;
      document.documentElement.dataset.theme = choice;
    }
  } catch {
    // Ignore storage errors
  }
  window.dispatchEvent(
    new CustomEvent(THEME_SYNC_EVENT, { detail: { choice, resolved } }),
  );
}

function readStoredThemeChoice(): ThemeChoice {
  if (typeof window === 'undefined') {
    return 'system';
  }
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === 'light' || raw === 'dark') {
      return raw;
    }
  } catch {
    // Ignore storage errors
  }
  return 'system';
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase();
}

export default function AccountSettingsPage() {
  const { locale, setLocale } = useWebLocale();
  const [session, setSession] = useState<WebAuthSession | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const [themeChoice, setThemeChoice] = useState<ThemeChoice>('system');
  const [selectedLang, setSelectedLang] = useState<SupportedWebLocale>(locale);
  const [savingLang, setSavingLang] = useState(false);

  const [profile, setProfile] = useState<UserMeDto | null>(null);
  const [locationPrecision, setLocationPrecision] =
    useState<LocationPrecision>('APPROXIMATE');
  const [showPhoneOnApproved, setShowPhoneOnApproved] = useState(false);
  const [lowDataMode, setLowDataMode] = useState(false);

  const [notifications, setNotifications] = useState<Record<string, boolean>>({
    newMessages: true,
    offers: true,
    priceDrops: true,
    savedSearchAlerts: true,
    visitReminders: true,
    marketing: false,
  });
  const [quietHoursEnabled, setQuietHoursEnabled] = useState(false);
  const [quietStartIst, setQuietStartIst] = useState('22:00');
  const [quietEndIst, setQuietEndIst] = useState('07:00');

  const [blockedUsers, setBlockedUsers] = useState<BlockUserDto[]>([]);
  const [loadingBlocks, setLoadingBlocks] = useState(false);
  const [unblockingId, setUnblockingId] = useState<string | null>(null);

  const [savingPrefs, setSavingPrefs] = useState(false);
  const [loggingOutAll, setLoggingOutAll] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    setSelectedLang(locale);
  }, [locale]);

  useEffect(() => {
    setSession(readWebSession());
    setThemeChoice(readStoredThemeChoice());
    try {
      const storedLang = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (
        storedLang &&
        (SUPPORTED_WEB_LOCALES as readonly string[]).includes(storedLang)
      ) {
        setSelectedLang(storedLang as SupportedWebLocale);
      }
    } catch {
      // Ignore storage errors
    }
    setHydrated(true);

    const onThemeSync = () => {
      setThemeChoice(readStoredThemeChoice());
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === THEME_STORAGE_KEY) {
        setThemeChoice(readStoredThemeChoice());
      }
    };
    const mql =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;
    const onMediaChange = (e: MediaQueryListEvent) => {
      if (readStoredThemeChoice() === 'system' && typeof document !== 'undefined') {
        document.documentElement.dataset.theme = e.matches ? 'dark' : 'light';
      }
    };

    window.addEventListener(THEME_SYNC_EVENT, onThemeSync);
    window.addEventListener('storage', onStorage);
    mql?.addEventListener('change', onMediaChange);

    const unsubSession = subscribeWebSession(() => {
      setSession(readWebSession());
    });
    return () => {
      window.removeEventListener(THEME_SYNC_EVENT, onThemeSync);
      window.removeEventListener('storage', onStorage);
      mql?.removeEventListener('change', onMediaChange);
      unsubSession();
    };
  }, []);

  const loadSettingsData = useCallback(async () => {
    setLoadingBlocks(true);
    setErrorMsg(null);
    try {
      const [meData, blocksData] = await Promise.all([
        apiFetch<UserMeDto>('/v1/me'),
        apiFetch<BlockUserDto[]>('/v1/me/blocks').catch(() => [] as BlockUserDto[]),
      ]);
      setProfile(meData);
      setLocationPrecision(meData.preferences.defaultLocationPrecision);
      setShowPhoneOnApproved(meData.preferences.showPhoneOnApproved);
      setLowDataMode(meData.preferences.lowDataMode);
      setQuietHoursEnabled(meData.preferences.quietHours.enabled);
      setQuietStartIst(meData.preferences.quietHours.startIst);
      setQuietEndIst(meData.preferences.quietHours.endIst);
      setNotifications((prev) => ({
        ...prev,
        ...meData.preferences.notifications,
      }));
      if (
        meData.language &&
        (SUPPORTED_WEB_LOCALES as readonly string[]).includes(meData.language)
      ) {
        setSelectedLang(meData.language as SupportedWebLocale);
      }
      setBlockedUsers(Array.isArray(blocksData) ? blocksData : []);
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : 'Could not load account settings.',
      );
    } finally {
      setLoadingBlocks(false);
    }
  }, []);

  useEffect(() => {
    if (session) {
      void loadSettingsData();
    }
  }, [session, loadSettingsData]);

  const handleSelectTheme = (next: ThemeChoice) => {
    setThemeChoice(next);
    applyThemeChoice(next);
    setSuccessMsg(`Appearance set to ${next.charAt(0).toUpperCase() + next.slice(1)} mode.`);
  };

  const handleLanguageChange = async (nextCode: SupportedWebLocale) => {
    setSelectedLang(nextCode);
    setLocale(nextCode);
    setErrorMsg(null);
    setSuccessMsg(null);

    const meta = WEB_LOCALE_METADATA[nextCode];
    if (!session) {
      setSuccessMsg(`Language preference saved: ${meta.nativeName} (${meta.englishName}).`);
      return;
    }

    setSavingLang(true);
    try {
      const apiLang: Language = nextCode === 'ml' ? 'ml' : 'en';
      const updated = await apiFetch<UserMeDto>('/v1/me', {
        method: 'PATCH',
        body: {
          language: apiLang,
          preferredLang: nextCode,
        },
      });
      setProfile(updated);
      const currentSession = readWebSession();
      if (currentSession) {
        writeWebSession({
          ...currentSession,
          user: {
            ...currentSession.user,
            preferredLanguage: nextCode,
          },
        });
      }
      setSuccessMsg(`Language updated to ${meta.nativeName} (${meta.englishName}).`);
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : 'Saved locally, but could not sync language to server.',
      );
    } finally {
      setSavingLang(false);
    }
  };

  const savePreferencesPatch = async (
    patch: {
      readonly defaultLocationPrecision?: LocationPrecision;
      readonly showPhoneOnApproved?: boolean;
      readonly lowDataMode?: boolean;
      readonly notifications?: Record<string, boolean>;
      readonly quietHours?: {
        readonly enabled: boolean;
        readonly startIst: string;
        readonly endIst: string;
      };
    },
    notice: string,
  ) => {
    if (!session) return;
    setSavingPrefs(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const updated = await apiFetch<UserMeDto>('/v1/me', {
        method: 'PATCH',
        body: {
          preferences: patch,
        },
      });
      setProfile(updated);
      setSuccessMsg(notice);
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : 'Could not save preference change.',
      );
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleUnblockUser = async (user: BlockUserDto) => {
    setUnblockingId(user.userId);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await apiFetch(`/v1/users/${encodeURIComponent(user.userId)}/block`, {
        method: 'DELETE',
      });
      setBlockedUsers((prev) => prev.filter((u) => u.userId !== user.userId));
      setSuccessMsg(`Unblocked ${user.displayName}.`);
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : `Could not unblock ${user.displayName}.`,
      );
    } finally {
      setUnblockingId(null);
    }
  };

  const handleLogoutAllDevices = async () => {
    if (!session) return;
    if (
      typeof window !== 'undefined' &&
      !window.confirm(
        'Log out of ALL devices? You will need to sign in again on this browser and all mobile apps.',
      )
    ) {
      return;
    }
    setLoggingOutAll(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await apiFetch('/v1/auth/logout', {
        method: 'POST',
        body: {
          allDevices: true,
          refreshToken: session.refreshToken,
        },
      });
      writeWebSession(null);
      setProfile(null);
      setBlockedUsers([]);
      setSuccessMsg('Signed out of all devices successfully.');
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : 'Could not log out all devices right now.',
      );
    } finally {
      setLoggingOutAll(false);
    }
  };

  if (!hydrated) {
    return (
      <div style={{ padding: '32px', color: 'var(--sx-ink-secondary)', fontSize: '15px' }}>
        Loading settings…
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* Header */}
      <header
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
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
            <Link
              href="/me"
              style={{ color: 'var(--sx-brand)', textDecoration: 'none', fontWeight: 700 }}
            >
              ← Account &amp; Seller Dashboard
            </Link>
          </div>
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 800, color: 'var(--sx-ink)' }}>
            Settings &amp; Preferences
          </h1>
          <p style={{ margin: '4px 0 0', color: 'var(--sx-ink-secondary)', fontSize: '14px' }}>
            Appearance, Indian languages, location privacy, blocked users, quiet hours, and device sessions.
          </p>
        </div>

        {session ? (
          <Link
            href={`/seller/${encodeURIComponent(profile?.id ?? session.user.id)}`}
            style={{
              padding: '9px 14px',
              borderRadius: '9px',
              border: '1px solid var(--sx-border)',
              backgroundColor: 'var(--sx-surface-subtle)',
              color: 'var(--sx-ink)',
              fontSize: '13px',
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            View Public Profile →
          </Link>
        ) : null}
      </header>

      {errorMsg && (
        <div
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

      {/* 1. Appearance */}
      <section
        aria-labelledby="settings-appearance-heading"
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
        <div>
          <h2
            id="settings-appearance-heading"
            style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: 'var(--sx-ink)' }}
          >
            Appearance
          </h2>
          <p style={{ margin: '3px 0 0', fontSize: '13px', color: 'var(--sx-ink-muted)' }}>
            Choose how Sell-Ox looks on this device. Syncs immediately across all pages.
          </p>
        </div>

        <div
          role="radiogroup"
          aria-label="Theme preference"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: '12px',
          }}
        >
          {(
            [
              { key: 'light', title: 'Light', desc: 'Crisp daylight surfaces' },
              { key: 'dark', title: 'Dark', desc: 'Low-glare night palette' },
              { key: 'system', title: 'System', desc: 'Matches OS appearance' },
            ] as const
          ).map((opt) => {
            const active = themeChoice === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => handleSelectTheme(opt.key)}
                style={{
                  textAlign: 'left',
                  padding: '14px 16px',
                  borderRadius: '12px',
                  border: active
                    ? '2px solid var(--sx-brand)'
                    : '1px solid var(--sx-border)',
                  backgroundColor: active
                    ? 'var(--sx-brand-soft)'
                    : 'var(--sx-surface-subtle)',
                  color: 'var(--sx-ink)',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                }}
              >
                <strong style={{ fontSize: '14.5px', fontWeight: 800 }}>
                  {opt.title} {active ? '✓' : ''}
                </strong>
                <span style={{ fontSize: '12px', color: 'var(--sx-ink-muted)' }}>
                  {opt.desc}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Language */}
      <section
        aria-labelledby="settings-language-heading"
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '22px 24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <div>
          <h2
            id="settings-language-heading"
            style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: 'var(--sx-ink)' }}
          >
            Language ({SUPPORTED_WEB_LOCALES.length} Indian Languages)
          </h2>
          <p style={{ margin: '3px 0 0', fontSize: '13px', color: 'var(--sx-ink-muted)' }}>
            Select your preferred display language across web and mobile notifications.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <select
            aria-label="Preferred Marketplace Language"
            value={selectedLang}
            disabled={savingLang}
            onChange={(e) =>
              void handleLanguageChange(e.target.value as SupportedWebLocale)
            }
            style={{
              padding: '10px 14px',
              borderRadius: '10px',
              border: '1px solid var(--sx-border)',
              backgroundColor: 'var(--sx-surface-subtle)',
              color: 'var(--sx-ink)',
              fontSize: '14px',
              fontWeight: 600,
              minWidth: '280px',
            }}
          >
            {SUPPORTED_WEB_LOCALES.map((code) => {
              const meta = WEB_LOCALE_METADATA[code];
              return (
                <option key={code} value={code} lang={meta.bcp47}>
                  {meta.nativeName} — {meta.englishName}
                  {meta.reviewed ? '' : ' (Beta)'}
                </option>
              );
            })}
          </select>
          {savingLang && (
            <span style={{ fontSize: '12.5px', color: 'var(--sx-ink-muted)' }}>
              Saving language…
            </span>
          )}
        </div>
      </section>

      {!session ? (
        <section
          style={{
            backgroundColor: 'var(--sx-surface)',
            border: '1px solid var(--sx-border)',
            borderRadius: '16px',
            padding: '28px',
            textAlign: 'center',
          }}
        >
          <h2 style={{ margin: '0 0 8px', fontSize: '19px', fontWeight: 800, color: 'var(--sx-ink)' }}>
            Sign in to manage Privacy, Blocked Users &amp; Notification Settings
          </h2>
          <p style={{ margin: '0 0 18px', fontSize: '14px', color: 'var(--sx-ink-secondary)' }}>
            Your theme and language preferences are saved locally on this device.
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
            Sign In
          </Link>
        </section>
      ) : (
        <>
          {/* 3. Privacy & Safety */}
          <section
            aria-labelledby="settings-privacy-heading"
            style={{
              backgroundColor: 'var(--sx-surface)',
              border: '1px solid var(--sx-border)',
              borderRadius: '16px',
              padding: '22px 24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '18px',
            }}
          >
            <div>
              <h2
                id="settings-privacy-heading"
                style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: 'var(--sx-ink)' }}
              >
                Privacy &amp; Safety
              </h2>
              <p style={{ margin: '3px 0 0', fontSize: '13px', color: 'var(--sx-ink-muted)' }}>
                Control default map pin fuzzing, phone visibility, and blocked accounts.
              </p>
            </div>

            {/* Default Location Precision */}
            <div
              style={{
                padding: '14px 16px',
                borderRadius: '12px',
                backgroundColor: 'var(--sx-surface-subtle)',
                border: '1px solid var(--sx-border-subtle)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
              }}
            >
              <div style={{ maxWidth: '520px' }}>
                <strong style={{ fontSize: '14px', color: 'var(--sx-ink)', display: 'block' }}>
                  Default Location Precision
                </strong>
                <span style={{ fontSize: '12.5px', color: 'var(--sx-ink-muted)' }}>
                  APPROXIMATE protects your privacy with a 250–600m neighbourhood ring. EXACT pins the precise spot.
                </span>
              </div>

              <div
                role="group"
                aria-label="Default location precision"
                style={{
                  display: 'inline-flex',
                  borderRadius: '8px',
                  border: '1px solid var(--sx-border)',
                  overflow: 'hidden',
                }}
              >
                {(['APPROXIMATE', 'EXACT'] as const).map((prec) => {
                  const active = locationPrecision === prec;
                  return (
                    <button
                      key={prec}
                      type="button"
                      disabled={savingPrefs}
                      onClick={() => {
                        setLocationPrecision(prec);
                        void savePreferencesPatch(
                          { defaultLocationPrecision: prec },
                          `Default location precision set to ${prec}.`,
                        );
                      }}
                      style={{
                        padding: '8px 14px',
                        border: 'none',
                        borderRight:
                          prec === 'APPROXIMATE'
                            ? '1px solid var(--sx-border)'
                            : 'none',
                        backgroundColor: active
                          ? 'var(--sx-brand)'
                          : 'var(--sx-surface)',
                        color: active ? '#FFFFFF' : 'var(--sx-ink-secondary)',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        cursor: savingPrefs ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {prec}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Show Phone on Approved */}
            <label
              style={{
                padding: '14px 16px',
                borderRadius: '12px',
                backgroundColor: 'var(--sx-surface-subtle)',
                border: '1px solid var(--sx-border-subtle)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '14px',
                cursor: 'pointer',
              }}
            >
              <div>
                <strong style={{ fontSize: '14px', color: 'var(--sx-ink)', display: 'block' }}>
                  Show Phone Number on Approved Deals
                </strong>
                <span style={{ fontSize: '12.5px', color: 'var(--sx-ink-muted)' }}>
                  Only share your phone number with a buyer after you explicitly approve their offer or visit request.
                </span>
              </div>
              <input
                type="checkbox"
                checked={showPhoneOnApproved}
                disabled={savingPrefs}
                onChange={(e) => {
                  const next = e.target.checked;
                  setShowPhoneOnApproved(next);
                  void savePreferencesPatch(
                    { showPhoneOnApproved: next },
                    next
                      ? 'Phone sharing enabled for approved buyers.'
                      : 'Phone number kept private even on approved deals.',
                  );
                }}
                style={{ width: '18px', height: '18px', accentColor: 'var(--sx-brand)' }}
              />
            </label>

            {/* Low Data Mode */}
            <label
              style={{
                padding: '14px 16px',
                borderRadius: '12px',
                backgroundColor: 'var(--sx-surface-subtle)',
                border: '1px solid var(--sx-border-subtle)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '14px',
                cursor: 'pointer',
              }}
            >
              <div>
                <strong style={{ fontSize: '14px', color: 'var(--sx-ink)', display: 'block' }}>
                  Low Data Mode
                </strong>
                <span style={{ fontSize: '12.5px', color: 'var(--sx-ink-muted)' }}>
                  Prefer compact 320px thumbnails on slower mobile connections.
                </span>
              </div>
              <input
                type="checkbox"
                checked={lowDataMode}
                disabled={savingPrefs}
                onChange={(e) => {
                  const next = e.target.checked;
                  setLowDataMode(next);
                  void savePreferencesPatch(
                    { lowDataMode: next },
                    next ? 'Low Data Mode enabled.' : 'Low Data Mode disabled.',
                  );
                }}
                style={{ width: '18px', height: '18px', accentColor: 'var(--sx-brand)' }}
              />
            </label>

            {/* Blocked Users Manager */}
            <div
              style={{
                padding: '16px',
                borderRadius: '12px',
                backgroundColor: 'var(--sx-surface-subtle)',
                border: '1px solid var(--sx-border-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <div>
                  <strong style={{ fontSize: '14.5px', color: 'var(--sx-ink)', display: 'block' }}>
                    Blocked Users ({blockedUsers.length})
                  </strong>
                  <span style={{ fontSize: '12.5px', color: 'var(--sx-ink-muted)' }}>
                    Blocked accounts cannot message you, submit offers, or view your contact details.
                  </span>
                </div>
                <button
                  type="button"
                  disabled={loadingBlocks}
                  onClick={() => void loadSettingsData()}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--sx-border)',
                    backgroundColor: 'var(--sx-surface)',
                    color: 'var(--sx-ink)',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    cursor: loadingBlocks ? 'not-allowed' : 'pointer',
                  }}
                >
                  {loadingBlocks ? 'Refreshing…' : 'Refresh'}
                </button>
              </div>

              {blockedUsers.length === 0 ? (
                <div style={{ fontSize: '13px', color: 'var(--sx-ink-muted)', padding: '8px 0' }}>
                  You haven&apos;t blocked any users.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {blockedUsers.map((u) => (
                    <div
                      key={u.userId}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '10px 12px',
                        borderRadius: '10px',
                        backgroundColor: 'var(--sx-surface)',
                        border: '1px solid var(--sx-border)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div
                          style={{
                            width: '34px',
                            height: '34px',
                            borderRadius: '999px',
                            backgroundColor: 'var(--sx-brand-soft)',
                            color: 'var(--sx-brand)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 800,
                            fontSize: '13px',
                            overflow: 'hidden',
                            flexShrink: 0,
                          }}
                        >
                          {u.avatarUrl ? (
                            <img
                              src={u.avatarUrl}
                              alt={u.displayName}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                          ) : (
                            getInitials(u.displayName)
                          )}
                        </div>
                        <div>
                          <strong style={{ fontSize: '13.5px', color: 'var(--sx-ink)', display: 'block' }}>
                            {u.displayName}
                          </strong>
                          <span style={{ fontSize: '11.5px', color: 'var(--sx-ink-muted)' }}>
                            Blocked on {new Date(u.blockedAt).toLocaleDateString('en-IN')}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={unblockingId === u.userId}
                        onClick={() => void handleUnblockUser(u)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '8px',
                          border: '1px solid var(--sx-border)',
                          backgroundColor: 'var(--sx-surface-elevated)',
                          color: 'var(--sx-ink)',
                          fontSize: '12.5px',
                          fontWeight: 700,
                          cursor: unblockingId === u.userId ? 'not-allowed' : 'pointer',
                        }}
                      >
                        {unblockingId === u.userId ? 'Unblocking…' : 'Unblock'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* 4. Notifications & Quiet Hours */}
          <section
            aria-labelledby="settings-notifications-heading"
            style={{
              backgroundColor: 'var(--sx-surface)',
              border: '1px solid var(--sx-border)',
              borderRadius: '16px',
              padding: '22px 24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
            }}
          >
            <div>
              <h2
                id="settings-notifications-heading"
                style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: 'var(--sx-ink)' }}
              >
                Notifications &amp; Quiet Hours
              </h2>
              <p style={{ margin: '3px 0 0', fontSize: '13px', color: 'var(--sx-ink-muted)' }}>
                Choose which updates reach you and silence non-urgent push notifications overnight (IST).
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {NOTIFICATION_CHANNELS.map((ch) => {
                const checked = notifications[ch.key] !== false;
                return (
                  <label
                    key={ch.key}
                    style={{
                      padding: '12px 14px',
                      borderRadius: '10px',
                      backgroundColor: 'var(--sx-surface-subtle)',
                      border: '1px solid var(--sx-border-subtle)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '12px',
                      cursor: 'pointer',
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: '13.5px', color: 'var(--sx-ink)', display: 'block' }}>
                        {ch.label}
                      </strong>
                      <span style={{ fontSize: '12px', color: 'var(--sx-ink-muted)' }}>
                        {ch.description}
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={savingPrefs}
                      onChange={(e) => {
                        const nextMap = { ...notifications, [ch.key]: e.target.checked };
                        setNotifications(nextMap);
                        void savePreferencesPatch(
                          { notifications: nextMap },
                          `${ch.label} notifications ${e.target.checked ? 'enabled' : 'muted'}.`,
                        );
                      }}
                      style={{ width: '18px', height: '18px', accentColor: 'var(--sx-brand)' }}
                    />
                  </label>
                );
              })}
            </div>

            {/* Quiet Hours */}
            <div
              style={{
                padding: '14px 16px',
                borderRadius: '12px',
                backgroundColor: 'var(--sx-surface-subtle)',
                border: '1px solid var(--sx-border-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <label
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                  cursor: 'pointer',
                }}
              >
                <div>
                  <strong style={{ fontSize: '14px', color: 'var(--sx-ink)', display: 'block' }}>
                    Quiet Hours (IST)
                  </strong>
                  <span style={{ fontSize: '12.5px', color: 'var(--sx-ink-muted)' }}>
                    Hold push alerts during sleeping hours and deliver them in the morning.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={quietHoursEnabled}
                  disabled={savingPrefs}
                  onChange={(e) => {
                    const nextEnabled = e.target.checked;
                    setQuietHoursEnabled(nextEnabled);
                    void savePreferencesPatch(
                      {
                        quietHours: {
                          enabled: nextEnabled,
                          startIst: quietStartIst,
                          endIst: quietEndIst,
                        },
                      },
                      nextEnabled
                        ? `Quiet Hours enabled (${quietStartIst}–${quietEndIst} IST).`
                        : 'Quiet Hours disabled.',
                    );
                  }}
                  style={{ width: '18px', height: '18px', accentColor: 'var(--sx-brand)' }}
                />
              </label>

              {quietHoursEnabled && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <label style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--sx-ink-secondary)' }}>
                    Start (IST):{' '}
                    <input
                      type="time"
                      value={quietStartIst}
                      onChange={(e) => setQuietStartIst(e.target.value)}
                      style={{
                        marginLeft: '6px',
                        padding: '6px 10px',
                        borderRadius: '8px',
                        border: '1px solid var(--sx-border)',
                        backgroundColor: 'var(--sx-surface)',
                        color: 'var(--sx-ink)',
                        fontSize: '13px',
                      }}
                    />
                  </label>
                  <label style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--sx-ink-secondary)' }}>
                    End (IST):{' '}
                    <input
                      type="time"
                      value={quietEndIst}
                      onChange={(e) => setQuietEndIst(e.target.value)}
                      style={{
                        marginLeft: '6px',
                        padding: '6px 10px',
                        borderRadius: '8px',
                        border: '1px solid var(--sx-border)',
                        backgroundColor: 'var(--sx-surface)',
                        color: 'var(--sx-ink)',
                        fontSize: '13px',
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    disabled={savingPrefs}
                    onClick={() =>
                      void savePreferencesPatch(
                        {
                          quietHours: {
                            enabled: quietHoursEnabled,
                            startIst: quietStartIst,
                            endIst: quietEndIst,
                          },
                        },
                        `Quiet Hours updated to ${quietStartIst}–${quietEndIst} IST.`,
                      )
                    }
                    style={{
                      padding: '7px 14px',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: 'var(--sx-brand)',
                      color: '#FFFFFF',
                      fontSize: '12.5px',
                      fontWeight: 700,
                      cursor: savingPrefs ? 'not-allowed' : 'pointer',
                    }}
                  >
                    Save Quiet Hours
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* 5. Account Controls */}
          <section
            aria-labelledby="settings-account-heading"
            style={{
              backgroundColor: 'var(--sx-surface)',
              border: '1px solid var(--sx-danger)',
              borderRadius: '16px',
              padding: '22px 24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }}
          >
            <div>
              <h2
                id="settings-account-heading"
                style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: 'var(--sx-ink)' }}
              >
                Account &amp; Session Controls
              </h2>
              <p style={{ margin: '3px 0 0', fontSize: '13px', color: 'var(--sx-ink-muted)' }}>
                Sign out across all active web &amp; mobile sessions or initiate DPDP 2023 account deletion.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
              <button
                type="button"
                disabled={loggingOutAll}
                onClick={() => void handleLogoutAllDevices()}
                style={{
                  padding: '10px 16px',
                  borderRadius: '10px',
                  border: '1px solid var(--sx-border)',
                  backgroundColor: 'var(--sx-surface-elevated)',
                  color: 'var(--sx-ink)',
                  fontSize: '13.5px',
                  fontWeight: 800,
                  cursor: loggingOutAll ? 'not-allowed' : 'pointer',
                }}
              >
                {loggingOutAll ? 'Logging out all devices…' : 'Logout All Devices'}
              </button>

              <Link
                href="/account/delete"
                style={{
                  padding: '10px 16px',
                  borderRadius: '10px',
                  border: '1px solid var(--sx-danger)',
                  backgroundColor: 'var(--sx-danger-soft)',
                  color: 'var(--sx-danger)',
                  fontSize: '13.5px',
                  fontWeight: 800,
                  textDecoration: 'none',
                }}
              >
                Delete Account →
              </Link>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
