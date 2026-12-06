const prisma = require('../../config/prisma');
const ApiResponse = require('../../utils/ApiResponse');
const ApiError = require('../../utils/ApiError');
const { haversineDistanceKm, getBoundingBox } = require('../../utils/geo');

const TRADE_CATEGORIES = [
  'PLUMBER',
  'ELECTRICIAN',
  'PAINTER',
  'CARPENTER',
  'MASON',
  'TILER',
  'WELDER',
  'AC_TECH',
  'GARDENER',
  'CLEANER',
  'MECHANIC',
  'CCTV_TECH',
  'ALUMINIUM',
  'WELL_BORING',
  'PEST_CONTROL',
  'SEPTIC',
  'COCONUT_CLIMBER',
  'AGRICULTURE',
  'LOADER',
  'TAILOR',
  'COOK',
  'EVENT_SETUP',
  'GENERAL_HELPER',
];

const SAFE_USER_SELECT = {
  id: true,
  displayName: true,
  handle: true,
  avatarUrl: true,
  phone: true,
};

function parseTrade(rawTrade) {
  const normalized = String(rawTrade || '').trim().toUpperCase();
  if (!TRADE_CATEGORIES.includes(normalized)) {
    throw ApiError.badRequest(
      `Invalid trade category. Must be one of: ${TRADE_CATEGORIES.join(', ')}`
    );
  }
  return normalized;
}

function parseCoordinate(value, name, min, max) {
  if (value === undefined || value === null || value === '') {
    throw ApiError.badRequest(`${name} is required`);
  }
  const num = Number(value);
  if (!Number.isFinite(num) || num < min || num > max) {
    throw ApiError.badRequest(`${name} must be a valid number between ${min} and ${max}`);
  }
  return num;
}

function parseNonNegativeFloat(value, name) {
  if (value === undefined || value === null || value === '') {
    throw ApiError.badRequest(`${name} is required`);
  }
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    throw ApiError.badRequest(`${name} must be a non-negative number`);
  }
  return num;
}

function parseBoolean(value, name) {
  if (typeof value === 'boolean') return value;
  if (value === 'true') return true;
  if (value === 'false') return false;
  throw ApiError.badRequest(`${name} must be a boolean`);
}

/**
 * Register or update the authenticated user's worker profile.
 * POST /v1/workers/register
 */
const registerWorker = async (req, res, next) => {
  try {
    const {
      trade,
      dailyRate,
      experience,
      serviceRadiusKm,
      isAvailable,
      bio,
      locality,
      lat,
      lng,
    } = req.body;

    const parsedTrade = parseTrade(trade);
    const parsedDailyRate = parseNonNegativeFloat(dailyRate, 'dailyRate');
    const parsedLat = parseCoordinate(lat, 'lat', -90, 90);
    const parsedLng = parseCoordinate(lng, 'lng', -180, 180);

    const createData = {
      userId: req.user.id,
      trade: parsedTrade,
      dailyRate: parsedDailyRate,
      lat: parsedLat,
      lng: parsedLng,
      experience: 1,
      serviceRadiusKm: 15,
      isAvailable: true,
      bio: '',
      locality: '',
    };

    const updateData = {
      trade: parsedTrade,
      dailyRate: parsedDailyRate,
      lat: parsedLat,
      lng: parsedLng,
    };

    if (experience !== undefined) {
      const parsedExp = Number(experience);
      if (!Number.isInteger(parsedExp) || parsedExp < 0) {
        throw ApiError.badRequest('experience must be a non-negative integer');
      }
      createData.experience = parsedExp;
      updateData.experience = parsedExp;
    }

    if (serviceRadiusKm !== undefined) {
      const parsedRadius = Number(serviceRadiusKm);
      if (!Number.isFinite(parsedRadius) || parsedRadius <= 0) {
        throw ApiError.badRequest('serviceRadiusKm must be a positive number');
      }
      createData.serviceRadiusKm = parsedRadius;
      updateData.serviceRadiusKm = parsedRadius;
    }

    if (isAvailable !== undefined) {
      const parsedAvail = parseBoolean(isAvailable, 'isAvailable');
      createData.isAvailable = parsedAvail;
      updateData.isAvailable = parsedAvail;
    }

    if (bio !== undefined) {
      const parsedBio = String(bio).trim();
      createData.bio = parsedBio;
      updateData.bio = parsedBio;
    }

    if (locality !== undefined) {
      const parsedLocality = String(locality).trim();
      createData.locality = parsedLocality;
      updateData.locality = parsedLocality;
    }

    const profile = await prisma.workerProfile.upsert({
      where: { userId: req.user.id },
      create: createData,
      update: updateData,
      include: {
        user: { select: SAFE_USER_SELECT },
      },
    });

    return ApiResponse.created(res, profile, 'Worker profile registered successfully');
  } catch (err) {
    next(err);
  }
};

/**
 * Update the authenticated user's worker profile.
 * PATCH /v1/workers/me
 */
const updateMyWorkerProfile = async (req, res, next) => {
  try {
    const existing = await prisma.workerProfile.findUnique({
      where: { userId: req.user.id },
      select: { id: true },
    });

    if (!existing) {
      throw ApiError.notFound('Worker profile not found. Please register first.');
    }

    const {
      trade,
      dailyRate,
      experience,
      serviceRadiusKm,
      isAvailable,
      bio,
      locality,
      lat,
      lng,
    } = req.body;

    const updateData = {};

    if (trade !== undefined) {
      updateData.trade = parseTrade(trade);
    }
    if (dailyRate !== undefined) {
      updateData.dailyRate = parseNonNegativeFloat(dailyRate, 'dailyRate');
    }
    if (experience !== undefined) {
      const parsedExp = Number(experience);
      if (!Number.isInteger(parsedExp) || parsedExp < 0) {
        throw ApiError.badRequest('experience must be a non-negative integer');
      }
      updateData.experience = parsedExp;
    }
    if (serviceRadiusKm !== undefined) {
      const parsedRadius = Number(serviceRadiusKm);
      if (!Number.isFinite(parsedRadius) || parsedRadius <= 0) {
        throw ApiError.badRequest('serviceRadiusKm must be a positive number');
      }
      updateData.serviceRadiusKm = parsedRadius;
    }
    if (isAvailable !== undefined) {
      updateData.isAvailable = parseBoolean(isAvailable, 'isAvailable');
    }
    if (bio !== undefined) {
      updateData.bio = String(bio).trim();
    }
    if (locality !== undefined) {
      updateData.locality = String(locality).trim();
    }
    if (lat !== undefined) {
      updateData.lat = parseCoordinate(lat, 'lat', -90, 90);
    }
    if (lng !== undefined) {
      updateData.lng = parseCoordinate(lng, 'lng', -180, 180);
    }

    const updated = await prisma.workerProfile.update({
      where: { userId: req.user.id },
      data: updateData,
      include: {
        user: { select: SAFE_USER_SELECT },
      },
    });

    return ApiResponse.success(res, updated, 'Worker profile updated successfully');
  } catch (err) {
    next(err);
  }
};

/**
 * Get the authenticated user's worker profile (or null).
 * GET /v1/workers/me
 */
const getMyWorkerProfile = async (req, res, next) => {
  try {
    const profile = await prisma.workerProfile.findUnique({
      where: { userId: req.user.id },
      include: {
        user: { select: SAFE_USER_SELECT },
      },
    });

    return ApiResponse.success(res, profile || null);
  } catch (err) {
    next(err);
  }
};

/**
 * Discover nearby workers with optional trade, availability, search, and sort filters.
 * GET /v1/workers/nearby
 */
const getNearbyWorkers = async (req, res, next) => {
  try {
    const {
      lat,
      lng,
      radiusKm = 25,
      trade,
      availableOnly,
      search,
      sort = 'nearest',
    } = req.query;

    const centerLat = parseFloat(lat);
    const centerLng = parseFloat(lng);
    const hasCoords = Number.isFinite(centerLat) && Number.isFinite(centerLng);
    const parsedRadius = parseFloat(radiusKm);
    const radius = Number.isFinite(parsedRadius) && parsedRadius > 0 ? parsedRadius : 25;

    const where = {};

    if (trade && String(trade).trim().toUpperCase() !== 'ALL') {
      where.trade = parseTrade(trade);
    }

    if (availableOnly === 'true' || availableOnly === true) {
      where.isAvailable = true;
    }

    if (search && String(search).trim()) {
      const q = String(search).trim();
      const tradeToken = q.toUpperCase().replace(/\s+/g, '_');
      const matchingTrades = TRADE_CATEGORIES.filter((t) => t.includes(tradeToken));

      where.OR = [
        { bio: { contains: q, mode: 'insensitive' } },
        { locality: { contains: q, mode: 'insensitive' } },
        { user: { displayName: { contains: q, mode: 'insensitive' } } },
        { user: { handle: { contains: q, mode: 'insensitive' } } },
        ...(matchingTrades.length > 0 ? [{ trade: { in: matchingTrades } }] : []),
      ];
    }

    if (hasCoords) {
      const box = getBoundingBox(centerLat, centerLng, radius);
      where.lat = { gte: box.minLat, lte: box.maxLat };
      where.lng = { gte: box.minLng, lte: box.maxLng };
    }

    const workers = await prisma.workerProfile.findMany({
      where,
      include: {
        user: { select: SAFE_USER_SELECT },
      },
    });

    let results = workers.map((worker) => {
      if (!hasCoords) {
        return { ...worker, distanceKm: null };
      }
      const rawDist = haversineDistanceKm(centerLat, centerLng, worker.lat, worker.lng);
      return {
        ...worker,
        _rawDist: rawDist,
        distanceKm: Math.round(rawDist * 10) / 10,
      };
    });

    if (hasCoords) {
      results = results
        .filter((w) => w._rawDist <= radius)
        .map(({ _rawDist, ...rest }) => rest);
    }

    const sortKey = String(sort || 'nearest').trim().toLowerCase();
    results.sort((a, b) => {
      const distDiff = (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity);
      switch (sortKey) {
        case 'rating':
          return b.rating - a.rating || b.jobsCompleted - a.jobsCompleted || distDiff;
        case 'lowest_rate':
          return a.dailyRate - b.dailyRate || b.rating - a.rating || distDiff;
        case 'jobs':
          return b.jobsCompleted - a.jobsCompleted || b.rating - a.rating || distDiff;
        case 'nearest':
        default:
          return distDiff || b.rating - a.rating;
      }
    });

    return ApiResponse.success(res, results);
  } catch (err) {
    next(err);
  }
};

/**
 * Get a worker profile by WorkerProfile.id or User.id along with recent reviews.
 * GET /v1/workers/:id
 */
const getWorkerById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const profile = await prisma.workerProfile.findFirst({
      where: {
        OR: [{ id }, { userId: id }],
      },
      include: {
        user: { select: SAFE_USER_SELECT },
      },
    });

    if (!profile) {
      throw ApiError.notFound('Worker profile not found');
    }

    const reviews = await prisma.jobReview.findMany({
      where: { targetUserId: profile.userId },
      orderBy: { createdAt: 'desc' },
      take: 20,
      include: {
        reviewer: {
          select: {
            id: true,
            displayName: true,
            handle: true,
            avatarUrl: true,
          },
        },
        job: {
          select: {
            id: true,
            title: true,
            trade: true,
            locality: true,
          },
        },
      },
    });

    return ApiResponse.success(res, { ...profile, reviews });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  registerWorker,
  updateMyWorkerProfile,
  getMyWorkerProfile,
  getNearbyWorkers,
  getWorkerById,
};
