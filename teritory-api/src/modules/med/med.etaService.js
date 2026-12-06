const redisClient = require('../../config/redis');
const { haversineDistanceKm } = require('../../utils/geo');
const { getLocalDateParts } = require('./med.slotEngine');

const ROAD_WINDING_FACTOR = 1.34;
const OSRM_BASE_URL = process.env.OSRM_BASE_URL || 'https://router.project-osrm.org';
const ETA_CACHE_TTL_SEC = 300;

const TRANSPORT_CONFIG = Object.freeze({
  '2W': { speedKmH: 30, parkingMin: 2, osrmProfile: 'driving', speedAdjustment: 0.85 },
  CAR: { speedKmH: 24, parkingMin: 4, osrmProfile: 'driving', speedAdjustment: 1.0 },
  WALK: { speedKmH: 4.8, parkingMin: 0, osrmProfile: 'foot', speedAdjustment: 1.0 },
});

function isPeakHourInTimezone(timezone = 'Asia/Kolkata', referenceDate = new Date()) {
  const { nowMinutesOfDay } = getLocalDateParts(timezone, undefined, referenceDate);
  // Peak traffic windows: 08:30-11:00 (510..660) and 16:30-20:00 (990..1200)
  return (
    (nowMinutesOfDay >= 510 && nowMinutesOfDay <= 660) ||
    (nowMinutesOfDay >= 990 && nowMinutesOfDay <= 1200)
  );
}

/**
 * Tier-1 multi-modal travel time estimator (fast, synchronous, zero network calls).
 */
function computeMultiModalEta(
  distanceKm,
  timezone = 'Asia/Kolkata',
  referenceDate = new Date(),
) {
  const safeDist = Math.max(0, Number(distanceKm) || 0);
  const roadDistanceKm = Math.round(safeDist * ROAD_WINDING_FACTOR * 10) / 10;
  const rawRoadKm = safeDist * ROAD_WINDING_FACTOR;
  const peakMultiplier = isPeakHourInTimezone(timezone, referenceDate) ? 1.2 : 1.0;

  const twoWheelerTravel = (rawRoadKm / TRANSPORT_CONFIG['2W'].speedKmH) * 60 * peakMultiplier;
  const carTravel = (rawRoadKm / TRANSPORT_CONFIG.CAR.speedKmH) * 60 * peakMultiplier;
  const walkTravel = (rawRoadKm / TRANSPORT_CONFIG.WALK.speedKmH) * 60;

  return {
    twoWheeler: Math.max(2, Math.round(twoWheelerTravel + TRANSPORT_CONFIG['2W'].parkingMin)),
    car: Math.max(4, Math.round(carTravel + TRANSPORT_CONFIG.CAR.parkingMin)),
    walk: Math.max(1, Math.round(walkTravel + TRANSPORT_CONFIG.WALK.parkingMin)),
    roadDistanceKm,
    isPeakHour: peakMultiplier > 1,
  };
}

function etaForTransport(etaObj, transport = '2W') {
  if (!etaObj) return 0;
  if (transport === 'CAR') return etaObj.car;
  if (transport === 'WALK') return etaObj.walk;
  return etaObj.twoWheeler;
}

const roundCoordForCache = (val) => Number(val).toFixed(3);

/**
 * Tier-2 OSRM road route + GeoJSON polyline with Redis cache (TTL 300s)
 * and deterministic Tier-1 fallback on timeout/network failure.
 */
async function fetchRoadRouteEta({
  fromLat,
  fromLng,
  toLat,
  toLng,
  transport = '2W',
  timezone = 'Asia/Kolkata',
}) {
  const cfg = TRANSPORT_CONFIG[transport] || TRANSPORT_CONFIG['2W'];
  const cacheKey = `med:eta:${transport}:${roundCoordForCache(fromLat)}:${roundCoordForCache(fromLng)}:${roundCoordForCache(toLat)}:${roundCoordForCache(toLng)}`;

  try {
    const cached = await redisClient.get(cacheKey);
    if (cached) {
      const parsed = JSON.parse(cached);
      return { ...parsed, source: 'cache' };
    }
  } catch (_err) {
    // Ignore cache read failures and proceed
  }

  const straightKm = haversineDistanceKm(fromLat, fromLng, toLat, toLng);
  const tier1 = computeMultiModalEta(straightKm, timezone);

  const url = `${OSRM_BASE_URL}/route/v1/${cfg.osrmProfile}/${fromLng},${fromLat};${toLng},${toLat}?overview=simplified&geometries=geojson`;

  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(1800),
    });

    if (response.ok) {
      const data = await response.json();
      if (data && data.code === 'Ok' && Array.isArray(data.routes) && data.routes.length > 0) {
        const route = data.routes[0];
        const roadDistanceKm = Math.round((Number(route.distance || 0) / 1000) * 10) / 10;
        const rawMinutes = (Number(route.duration || 0) / 60) * cfg.speedAdjustment;
        const peakMultiplier = tier1.isPeakHour && transport !== 'WALK' ? 1.15 : 1.0;
        const durationMin = Math.max(
          transport === 'WALK' ? 1 : cfg.parkingMin,
          Math.round(rawMinutes * peakMultiplier + cfg.parkingMin),
        );

        const coords = Array.isArray(route.geometry?.coordinates)
          ? route.geometry.coordinates.map(([lng, lat]) => [lat, lng])
          : [
              [fromLat, fromLng],
              [toLat, toLng],
            ];

        const result = {
          roadDistanceKm,
          durationMin,
          polylineCoords: coords,
          source: 'osrm',
          transport,
        };

        try {
          await redisClient.set(cacheKey, JSON.stringify(result), 'EX', ETA_CACHE_TTL_SEC);
        } catch (_err) {
          // Ignore cache write failures
        }

        return result;
      }
    }
  } catch (_err) {
    // Timeout or network error -> fall back cleanly to Tier-1
  }

  const fallbackResult = {
    roadDistanceKm: tier1.roadDistanceKm,
    durationMin: etaForTransport(tier1, transport),
    polylineCoords: [
      [fromLat, fromLng],
      [toLat, toLng],
    ],
    source: 'tier1_fallback',
    transport,
  };

  try {
    await redisClient.set(cacheKey, JSON.stringify(fallbackResult), 'EX', 60);
  } catch (_err) {
    // Ignore cache write errors
  }

  return fallbackResult;
}

module.exports = {
  ROAD_WINDING_FACTOR,
  computeMultiModalEta,
  etaForTransport,
  fetchRoadRouteEta,
  isPeakHourInTimezone,
};
