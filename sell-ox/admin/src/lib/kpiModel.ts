import {
  MODE_KEYS,
  PHASE3_MODE_KEYS,
  type AdminMetricsDto,
  type ModeKey,
} from '@sellox/contracts';

// ============================================================================
// Platform KPI Overview & `< 4h` (240 min) Moderation SLA Ticker Model
// (`P3-ADM-01`, `01 §11.2`, `09 §12.3–12.4 #6`)
// ============================================================================

export const MODERATION_SLA_TARGET_MINUTES = 240; // < 4 hours target
export const MODERATION_SLA_WARNING_MINUTES = 180; // 3h early warning threshold

export type SlaHealthBand = 'HEALTHY' | 'WARNING' | 'BREACHED' | 'NO_DATA';

export interface ModerationSlaTickerViewModel {
  readonly medianMinutes: number | null;
  readonly targetMinutes: number;
  readonly remainingHeadroomMinutes: number | null;
  readonly band: SlaHealthBand;
  readonly formattedDuration: string;
  readonly statusLabel: string;
  readonly withinTarget: boolean;
}

export interface ModeSupplyRow {
  readonly modeKey: string;
  readonly label: string;
  readonly isPhase3Mode: boolean;
  readonly activeListings: number;
  readonly sharePct: number;
}

const MODE_LABELS: Readonly<Record<ModeKey, string>> = {
  all: 'All Modes',
  real_estate: 'Real Estate',
  motors: 'Motors',
  gadgets: 'Gadgets',
  appliances: 'Appliances',
  furniture: 'Furniture',
  fashion: 'Fashion & Lifestyle',
  hobbies: 'Hobbies, Books & Sports',
  pets: 'Pets & Supplies',
  commercial: 'Commercial & Industrial',
  free: 'Free & Giveaway',
};

const PHASE3_SET = new Set<string>(PHASE3_MODE_KEYS);

export function formatMinutesAsHoursAndMinutes(minutes: number): string {
  const rounded = Math.max(0, Math.round(minutes));
  const hours = Math.floor(rounded / 60);
  const mins = rounded % 60;
  if (hours === 0) {
    return `${mins}m`;
  }
  return `${hours}h ${mins.toString().padStart(2, '0')}m`;
}

export function evaluateModerationSlaTicker(
  medianModerationSlaMinutes: number | null,
): ModerationSlaTickerViewModel {
  if (medianModerationSlaMinutes === null) {
    return {
      medianMinutes: null,
      targetMinutes: MODERATION_SLA_TARGET_MINUTES,
      remainingHeadroomMinutes: null,
      band: 'NO_DATA',
      formattedDuration: '—',
      statusLabel: 'Inbox Zero — No pending SLA backlog',
      withinTarget: true,
    };
  }

  const headroom = Math.round(
    MODERATION_SLA_TARGET_MINUTES - medianModerationSlaMinutes,
  );
  const formatted = formatMinutesAsHoursAndMinutes(medianModerationSlaMinutes);

  if (medianModerationSlaMinutes >= MODERATION_SLA_TARGET_MINUTES) {
    return {
      medianMinutes: medianModerationSlaMinutes,
      targetMinutes: MODERATION_SLA_TARGET_MINUTES,
      remainingHeadroomMinutes: headroom,
      band: 'BREACHED',
      formattedDuration: formatted,
      statusLabel: `SLA Breached (${formatted} >= 4h target)`,
      withinTarget: false,
    };
  }

  if (medianModerationSlaMinutes >= MODERATION_SLA_WARNING_MINUTES) {
    return {
      medianMinutes: medianModerationSlaMinutes,
      targetMinutes: MODERATION_SLA_TARGET_MINUTES,
      remainingHeadroomMinutes: headroom,
      band: 'WARNING',
      formattedDuration: formatted,
      statusLabel: `Approaching 4h SLA (${headroom}m headroom)`,
      withinTarget: true,
    };
  }

  return {
    medianMinutes: medianModerationSlaMinutes,
    targetMinutes: MODERATION_SLA_TARGET_MINUTES,
    remainingHeadroomMinutes: headroom,
    band: 'HEALTHY',
    formattedDuration: formatted,
    statusLabel: `Within < 4h SLA (${formatted} median, ${headroom}m headroom)`,
    withinTarget: true,
  };
}

export function buildModeSupplyBreakdown(
  activeListingsByMode: Readonly<Record<string, number>>,
): ModeSupplyRow[] {
  const concreteModes = MODE_KEYS.filter((key) => key !== 'all');
  const seen = new Set<string>(concreteModes);
  const extraKeys = Object.keys(activeListingsByMode).filter(
    (k) => k !== 'all' && !seen.has(k),
  );
  const allKeys = [...concreteModes, ...extraKeys];

  const totalActive = allKeys.reduce(
    (acc, key) => acc + Math.max(0, activeListingsByMode[key] ?? 0),
    0,
  );

  return allKeys
    .map((key) => {
      const count = Math.max(0, activeListingsByMode[key] ?? 0);
      const knownLabel = (MODE_LABELS as Readonly<Record<string, string>>)[key];
      const sharePct =
        totalActive > 0
          ? Math.round((count / totalActive) * 1000) / 10
          : 0;
      return {
        modeKey: key,
        label: knownLabel ?? key,
        isPhase3Mode: PHASE3_SET.has(key),
        activeListings: count,
        sharePct,
      };
    })
    .sort((a, b) => b.activeListings - a.activeListings || a.modeKey.localeCompare(b.modeKey));
}

export const FALLBACK_ADMIN_METRICS: AdminMetricsDto = {
  openReports: 14,
  pendingReviewListings: 9,
  highRiskListingsLast24h: 3,
  activeListingsByMode: {
    real_estate: 1840,
    motors: 2310,
    gadgets: 3120,
    appliances: 980,
    furniture: 860,
    fashion: 640,
    hobbies: 410,
    pets: 195,
    commercial: 275,
    free: 320,
  },
  newUsersLast24h: 418,
  mcpCallsLast24h: 12840,
  medianModerationSlaMinutes: 42,
};
