const prisma = require('../../config/prisma');
const ApiResponse = require('../../utils/ApiResponse');
const ApiError = require('../../utils/ApiError');
const { haversineDistanceKm, getBoundingBox } = require('../../utils/geo');
const { notify } = require('../notifications/notifications.service');

const SAFE_USER_SELECT = {
  id: true,
  displayName: true,
  handle: true,
  avatarUrl: true,
  phone: true,
};

const PROPERTY_TYPES = ['LAND', 'HOUSE', 'APARTMENT', 'VILLA', 'COMMERCIAL', 'FARM'];
const PROPERTY_STATUSES = ['ACTIVE', 'SOLD', 'REMOVED'];
const INQUIRY_TYPES = ['CALL', 'CHAT', 'VISIT'];

const toFiniteNumber = (val) => {
  if (val === undefined || val === null || val === '' || typeof val === 'boolean') {
    return NaN;
  }
  const num = Number(val);
  return Number.isFinite(num) ? num : NaN;
};

const parseBoolean = (val, fallback) => {
  if (val === undefined || val === null) return fallback;
  if (typeof val === 'boolean') return val;
  if (val === 'true' || val === '1' || val === 1) return true;
  if (val === 'false' || val === '0' || val === 0) return false;
  return fallback;
};

const isValidLatLng = (lat, lng) =>
  Number.isFinite(lat) &&
  Number.isFinite(lng) &&
  lat >= -90 &&
  lat <= 90 &&
  lng >= -180 &&
  lng <= 180;

const parseBoundary = (boundary) => {
  if (boundary === undefined) return [];
  if (!Array.isArray(boundary)) {
    throw ApiError.badRequest('boundary must be an array of [lat, lng] or { lat, lng } points');
  }

  return boundary.map((point, index) => {
    if (Array.isArray(point)) {
      if (point.length < 2) {
        throw ApiError.badRequest(`boundary[${index}] must contain [lat, lng]`);
      }
      const lat = toFiniteNumber(point[0]);
      const lng = toFiniteNumber(point[1]);
      if (!isValidLatLng(lat, lng)) {
        throw ApiError.badRequest(`boundary[${index}] has invalid coordinates`);
      }
      return [lat, lng];
    }

    if (point && typeof point === 'object') {
      const lat = toFiniteNumber(point.lat);
      const lng = toFiniteNumber(point.lng);
      if (!isValidLatLng(lat, lng)) {
        throw ApiError.badRequest(`boundary[${index}] has invalid lat/lng coordinates`);
      }
      return { lat, lng };
    }

    throw ApiError.badRequest(
      `boundary[${index}] must be a [lat, lng] array or { lat, lng } object`
    );
  });
};

const parsePhotos = (photos) => {
  if (photos === undefined) return [];
  if (!Array.isArray(photos) || photos.some((p) => typeof p !== 'string' || !p.trim())) {
    throw ApiError.badRequest('photos must be an array of non-empty URL strings');
  }
  return photos.map((p) => p.trim());
};

const toCents = (area, areaUnit) => {
  if (!Number.isFinite(area) || area <= 0) return 0;
  const unit = String(areaUnit || 'cents').trim().toLowerCase();
  if (unit === 'acre' || unit === 'acres') return area * 100;
  if (unit === 'sqft' || unit === 'sq.ft' || unit === 'sq_ft') return area / 435.6;
  if (unit === 'sqm' || unit === 'sq.m' || unit === 'sq_m') return area / 40.4686;
  if (unit === 'hectare' || unit === 'hectares') return area * 247.105;
  if (unit === 'are' || unit === 'ares') return area * 2.47105;
  return area;
};

const syncAgentListingsCount = async (userId) => {
  const agent = await prisma.realEstateAgent.findUnique({
    where: { userId },
    select: { id: true },
  });
  if (!agent) return;

  const activeCount = await prisma.property.count({
    where: { userId, status: 'ACTIVE' },
  });
  await prisma.realEstateAgent.update({
    where: { userId },
    data: { listingsCount: activeCount },
  });
};

// GET /v1/properties/explore (and /, /nearby)
const exploreProperties = async (req, res, next) => {
  try {
    const {
      lat,
      lng,
      radiusKm = 25,
      type,
      minPrice,
      maxPrice,
      search,
      q: queryText,
      sort = 'newest',
    } = req.query;
    const searchStr = typeof search === 'string' && search.trim() ? search : queryText;
    const centerLat = toFiniteNumber(lat);
    const centerLng = toFiniteNumber(lng);
    const hasCoords = isValidLatLng(centerLat, centerLng);
    const parsedRadius = toFiniteNumber(radiusKm);
    const radius = Number.isFinite(parsedRadius) && parsedRadius > 0 ? parsedRadius : 25;

    const where = { status: 'ACTIVE' };

    if (type && String(type).toUpperCase() !== 'ALL') {
      const normalizedType = String(type).trim().toUpperCase();
      if (!PROPERTY_TYPES.includes(normalizedType)) {
        throw ApiError.badRequest(`type must be one of ${PROPERTY_TYPES.join(', ')}`);
      }
      where.type = normalizedType;
    }

    const parsedMinPrice = toFiniteNumber(minPrice);
    const parsedMaxPrice = toFiniteNumber(maxPrice);
    if (!Number.isNaN(parsedMinPrice) || !Number.isNaN(parsedMaxPrice)) {
      where.price = {};
      if (!Number.isNaN(parsedMinPrice)) where.price.gte = parsedMinPrice;
      if (!Number.isNaN(parsedMaxPrice)) where.price.lte = parsedMaxPrice;
    }

    if (typeof searchStr === 'string' && searchStr.trim()) {
      const q = searchStr.trim();
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { locality: { contains: q, mode: 'insensitive' } },
        { district: { contains: q, mode: 'insensitive' } },
      ];
    }

    if (hasCoords) {
      const box = getBoundingBox(centerLat, centerLng, radius);
      where.lat = { gte: box.minLat, lte: box.maxLat };
      where.lng = { gte: box.minLng, lte: box.maxLng };
    }

    const properties = await prisma.property.findMany({
      where,
      include: {
        user: { select: SAFE_USER_SELECT },
        _count: { select: { savedBy: true, inquiries: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 150,
    });

    let savedIds = new Set();
    if (req.user?.id && properties.length > 0) {
      const savedRows = await prisma.savedProperty.findMany({
        where: {
          userId: req.user.id,
          propertyId: { in: properties.map((p) => p.id) },
        },
        select: { propertyId: true },
      });
      savedIds = new Set(savedRows.map((s) => s.propertyId));
    }

    let results = properties.map((p) => ({
      ...p,
      isSaved: savedIds.has(p.id),
      distanceKm: hasCoords
        ? Math.round(haversineDistanceKm(centerLat, centerLng, p.lat, p.lng) * 10) / 10
        : null,
    }));

    if (hasCoords) {
      results = results.filter((p) => p.distanceKm <= radius);
    }

    const sortMode = String(sort || 'newest').trim().toLowerCase();
    if (sortMode === 'price_asc') {
      results.sort((a, b) => a.price - b.price);
    } else if (sortMode === 'price_desc') {
      results.sort((a, b) => b.price - a.price);
    } else if (sortMode === 'views' || sortMode === 'most_viewed') {
      results.sort((a, b) => b.viewsCount - a.viewsCount);
    } else if (sortMode === 'nearest' && hasCoords) {
      results.sort((a, b) => a.distanceKm - b.distanceKm);
    } else if (hasCoords && !req.query.sort) {
      results.sort((a, b) => a.distanceKm - b.distanceKm);
    }

    return ApiResponse.success(res, results);
  } catch (err) {
    next(err);
  }
};

// GET /v1/properties/my
const getMyProperties = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const myProperties = await prisma.property.findMany({
      where: { userId },
      include: {
        user: { select: SAFE_USER_SELECT },
        _count: { select: { savedBy: true, inquiries: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const savedRows = await prisma.savedProperty.findMany({
      where: { userId },
      include: {
        property: {
          include: {
            user: { select: SAFE_USER_SELECT },
            _count: { select: { savedBy: true, inquiries: true } },
          },
        },
      },
      orderBy: { savedAt: 'desc' },
    });

    const inquiries = await prisma.propertyInquiry.findMany({
      where: {
        OR: [{ fromUserId: userId }, { property: { userId } }],
      },
      include: {
        fromUser: { select: SAFE_USER_SELECT },
        property: {
          select: {
            id: true,
            userId: true,
            title: true,
            type: true,
            price: true,
            locality: true,
            district: true,
            photos: true,
            status: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const savedSet = new Set(savedRows.map((s) => s.propertyId));
    const formattedMyProperties = myProperties.map((p) => ({
      ...p,
      isSaved: savedSet.has(p.id),
    }));
    const savedProperties = savedRows.map((s) => ({
      ...s.property,
      savedAt: s.savedAt,
      isSaved: true,
    }));

    return ApiResponse.success(res, {
      myProperties: formattedMyProperties,
      savedProperties,
      inquiries,
    });
  } catch (err) {
    next(err);
  }
};

// GET /v1/properties/saved
const getSavedProperties = async (req, res, next) => {
  try {
    const saved = await prisma.savedProperty.findMany({
      where: { userId: req.user.id },
      include: {
        property: {
          include: {
            user: { select: SAFE_USER_SELECT },
            _count: { select: { savedBy: true, inquiries: true } },
          },
        },
      },
      orderBy: { savedAt: 'desc' },
    });

    const properties = saved.map((s) => ({
      ...s.property,
      savedAt: s.savedAt,
      isSaved: true,
    }));

    return ApiResponse.success(res, properties);
  } catch (err) {
    next(err);
  }
};

// GET /v1/properties/inquiries
const getMyInquiries = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const inquiries = await prisma.propertyInquiry.findMany({
      where: {
        OR: [{ fromUserId: userId }, { property: { userId } }],
      },
      include: {
        fromUser: { select: SAFE_USER_SELECT },
        property: {
          select: {
            id: true,
            userId: true,
            title: true,
            type: true,
            price: true,
            locality: true,
            district: true,
            photos: true,
            status: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return ApiResponse.success(res, inquiries);
  } catch (err) {
    next(err);
  }
};

// GET /v1/properties/agents/me
const getMyAgentProfile = async (req, res, next) => {
  try {
    const agent = await prisma.realEstateAgent.findUnique({
      where: { userId: req.user.id },
      include: { user: { select: SAFE_USER_SELECT } },
    });
    return ApiResponse.success(res, agent);
  } catch (err) {
    next(err);
  }
};

// GET /v1/properties/agents
const listAgents = async (req, res, next) => {
  try {
    const { locality, search } = req.query;
    const where = {};

    if (typeof locality === 'string' && locality.trim()) {
      where.locality = { contains: locality.trim(), mode: 'insensitive' };
    }

    if (typeof search === 'string' && search.trim()) {
      const q = search.trim();
      where.OR = [
        { agency: { contains: q, mode: 'insensitive' } },
        { locality: { contains: q, mode: 'insensitive' } },
        { bio: { contains: q, mode: 'insensitive' } },
        { user: { displayName: { contains: q, mode: 'insensitive' } } },
      ];
    }

    const agents = await prisma.realEstateAgent.findMany({
      where,
      include: {
        user: { select: SAFE_USER_SELECT },
      },
      orderBy: [{ isVerified: 'desc' }, { rating: 'desc' }, { listingsCount: 'desc' }, { createdAt: 'desc' }],
    });

    return ApiResponse.success(res, agents);
  } catch (err) {
    next(err);
  }
};

// POST /v1/properties/agents/register
const registerAgent = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { licenseNo, agency, locality, bio } = req.body || {};

    const existing = await prisma.realEstateAgent.findUnique({
      where: { userId },
      select: { id: true },
    });

    const activeCount = await prisma.property.count({
      where: { userId, status: 'ACTIVE' },
    });

    const createData = {
      userId,
      licenseNo: typeof licenseNo === 'string' && licenseNo.trim() ? licenseNo.trim() : null,
      agency: typeof agency === 'string' ? agency.trim() : '',
      locality: typeof locality === 'string' ? locality.trim() : '',
      bio: typeof bio === 'string' ? bio.trim() : '',
      listingsCount: activeCount,
    };

    const updateData = { listingsCount: activeCount };
    if (licenseNo !== undefined) {
      updateData.licenseNo =
        typeof licenseNo === 'string' && licenseNo.trim() ? licenseNo.trim() : null;
    }
    if (agency !== undefined && typeof agency === 'string') {
      updateData.agency = agency.trim();
    }
    if (locality !== undefined && typeof locality === 'string') {
      updateData.locality = locality.trim();
    }
    if (bio !== undefined && typeof bio === 'string') {
      updateData.bio = bio.trim();
    }

    const agent = await prisma.realEstateAgent.upsert({
      where: { userId },
      create: createData,
      update: updateData,
      include: {
        user: { select: SAFE_USER_SELECT },
      },
    });

    if (existing) {
      return ApiResponse.success(res, agent, 'Agent profile updated');
    }
    return ApiResponse.created(res, agent, 'Agent profile registered');
  } catch (err) {
    next(err);
  }
};

// GET /v1/properties/market-stats
const getMarketStats = async (req, res, next) => {
  try {
    const { lat, lng, radiusKm = 25 } = req.query;
    const centerLat = toFiniteNumber(lat);
    const centerLng = toFiniteNumber(lng);
    const hasCoords = isValidLatLng(centerLat, centerLng);
    const parsedRadius = toFiniteNumber(radiusKm);
    const radius = Number.isFinite(parsedRadius) && parsedRadius > 0 ? parsedRadius : 25;

    const where = { status: 'ACTIVE' };
    if (hasCoords) {
      const box = getBoundingBox(centerLat, centerLng, radius);
      where.lat = { gte: box.minLat, lte: box.maxLat };
      where.lng = { gte: box.minLng, lte: box.maxLng };
    }

    const properties = await prisma.property.findMany({
      where,
      include: {
        user: { select: SAFE_USER_SELECT },
      },
    });

    const filtered = hasCoords
      ? properties.filter(
          (p) => haversineDistanceKm(centerLat, centerLng, p.lat, p.lng) <= radius
        )
      : properties;

    const totalListings = filtered.length;

    let priceSum = 0;
    let pricePerCentSum = 0;
    let pricePerCentCount = 0;

    const typeBreakdown = {};
    for (const t of PROPERTY_TYPES) {
      typeBreakdown[t] = 0;
    }

    const sellerMap = new Map();

    for (const p of filtered) {
      priceSum += p.price;

      const cents = toCents(p.area, p.areaUnit);
      if (cents > 0) {
        pricePerCentSum += p.price / cents;
        pricePerCentCount += 1;
      }

      typeBreakdown[p.type] = (typeBreakdown[p.type] || 0) + 1;

      const existingSeller = sellerMap.get(p.userId);
      if (existingSeller) {
        existingSeller.listingsCount += 1;
        existingSeller.totalValue += p.price;
      } else {
        sellerMap.set(p.userId, {
          user: p.user,
          listingsCount: 1,
          totalValue: p.price,
        });
      }
    }

    const averagePrice = totalListings > 0 ? Math.round(priceSum / totalListings) : 0;
    const averagePricePerCent =
      pricePerCentCount > 0 ? Math.round(pricePerCentSum / pricePerCentCount) : 0;

    const topSellers = [...sellerMap.values()]
      .sort((a, b) => b.listingsCount - a.listingsCount || b.totalValue - a.totalValue)
      .slice(0, 10);

    return ApiResponse.success(res, {
      totalListings,
      totalActiveListings: totalListings,
      averagePricePerCent,
      avgPricePerCent: averagePricePerCent,
      averagePrice,
      avgPropertyPrice: averagePrice,
      typeBreakdown,
      topSellers,
    });
  } catch (err) {
    next(err);
  }
};

// GET /v1/properties/:id
const getPropertyById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const property = await prisma.property.findUnique({
      where: { id },
      include: {
        user: { select: SAFE_USER_SELECT },
        _count: { select: { savedBy: true, inquiries: true } },
      },
    });

    if (!property) {
      throw ApiError.notFound('Property not found');
    }

    let viewsCount = property.viewsCount;
    if (property.status === 'ACTIVE') {
      const updated = await prisma.property.update({
        where: { id },
        data: { viewsCount: { increment: 1 } },
        select: { viewsCount: true },
      });
      viewsCount = updated.viewsCount;
    }

    let isSaved = false;
    if (req.user?.id) {
      const saved = await prisma.savedProperty.findUnique({
        where: {
          userId_propertyId: { userId: req.user.id, propertyId: id },
        },
        select: { id: true },
      });
      isSaved = !!saved;
    }

    return ApiResponse.success(res, {
      ...property,
      viewsCount,
      isSaved,
    });
  } catch (err) {
    next(err);
  }
};

// POST /v1/properties
const createProperty = async (req, res, next) => {
  try {
    const {
      type = 'LAND',
      title,
      description = '',
      price,
      area,
      areaUnit = 'cents',
      facing = null,
      roadAccess,
      water,
      electricity,
      negotiable,
      locality = '',
      district = '',
      lat,
      lng,
      boundary,
      photos,
      contactPreference = 'PHONE',
    } = req.body || {};

    const normalizedType = String(type).trim().toUpperCase();
    if (!PROPERTY_TYPES.includes(normalizedType)) {
      throw ApiError.badRequest(`type must be one of ${PROPERTY_TYPES.join(', ')}`);
    }

    const trimmedTitle = typeof title === 'string' ? title.trim() : '';
    if (!trimmedTitle) {
      throw ApiError.badRequest('title is required');
    }

    const parsedPrice = toFiniteNumber(price);
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      throw ApiError.badRequest('price must be a positive number');
    }

    const parsedArea = toFiniteNumber(area);
    if (!Number.isFinite(parsedArea) || parsedArea <= 0) {
      throw ApiError.badRequest('area must be a positive number');
    }

    const parsedLat = toFiniteNumber(lat);
    const parsedLng = toFiniteNumber(lng);
    if (!isValidLatLng(parsedLat, parsedLng)) {
      throw ApiError.badRequest('Valid numeric lat and lng are required');
    }

    const validatedBoundary = parseBoundary(boundary);
    const validatedPhotos = parsePhotos(photos);

    const property = await prisma.property.create({
      data: {
        userId: req.user.id,
        type: normalizedType,
        title: trimmedTitle,
        description: typeof description === 'string' ? description.trim() : '',
        price: parsedPrice,
        area: parsedArea,
        areaUnit:
          typeof areaUnit === 'string' && areaUnit.trim() ? areaUnit.trim() : 'cents',
        facing: typeof facing === 'string' && facing.trim() ? facing.trim() : null,
        roadAccess: parseBoolean(roadAccess, true),
        water: parseBoolean(water, true),
        electricity: parseBoolean(electricity, true),
        negotiable: parseBoolean(negotiable, true),
        locality: typeof locality === 'string' ? locality.trim() : '',
        district: typeof district === 'string' ? district.trim() : '',
        lat: parsedLat,
        lng: parsedLng,
        boundary: validatedBoundary,
        photos: validatedPhotos,
        contactPreference:
          typeof contactPreference === 'string' && contactPreference.trim()
            ? contactPreference.trim()
            : 'PHONE',
      },
      include: {
        user: { select: SAFE_USER_SELECT },
        _count: { select: { savedBy: true, inquiries: true } },
      },
    });

    await syncAgentListingsCount(req.user.id);

    return ApiResponse.created(res, property, 'Property listed successfully');
  } catch (err) {
    next(err);
  }
};

// PATCH /v1/properties/:id
const updateProperty = async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await prisma.property.findUnique({
      where: { id },
      select: { id: true, userId: true, status: true },
    });

    if (!existing) {
      throw ApiError.notFound('Property not found');
    }
    if (existing.userId !== req.user.id) {
      throw ApiError.forbidden('You can only update your own property listings');
    }

    const {
      type,
      title,
      description,
      price,
      area,
      areaUnit,
      facing,
      roadAccess,
      water,
      electricity,
      negotiable,
      locality,
      district,
      lat,
      lng,
      boundary,
      photos,
      contactPreference,
      status,
    } = req.body || {};

    const data = {};

    if (type !== undefined) {
      const normalizedType = String(type).trim().toUpperCase();
      if (!PROPERTY_TYPES.includes(normalizedType)) {
        throw ApiError.badRequest(`type must be one of ${PROPERTY_TYPES.join(', ')}`);
      }
      data.type = normalizedType;
    }

    if (status !== undefined) {
      const normalizedStatus = String(status).trim().toUpperCase();
      if (!PROPERTY_STATUSES.includes(normalizedStatus)) {
        throw ApiError.badRequest(`status must be one of ${PROPERTY_STATUSES.join(', ')}`);
      }
      data.status = normalizedStatus;
    }

    if (title !== undefined) {
      const trimmed = typeof title === 'string' ? title.trim() : '';
      if (!trimmed) {
        throw ApiError.badRequest('title cannot be empty');
      }
      data.title = trimmed;
    }

    if (description !== undefined && typeof description === 'string') {
      data.description = description.trim();
    }

    if (price !== undefined) {
      const parsedPrice = toFiniteNumber(price);
      if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
        throw ApiError.badRequest('price must be a positive number');
      }
      data.price = parsedPrice;
    }

    if (area !== undefined) {
      const parsedArea = toFiniteNumber(area);
      if (!Number.isFinite(parsedArea) || parsedArea <= 0) {
        throw ApiError.badRequest('area must be a positive number');
      }
      data.area = parsedArea;
    }

    if (areaUnit !== undefined && typeof areaUnit === 'string' && areaUnit.trim()) {
      data.areaUnit = areaUnit.trim();
    }

    if (facing !== undefined) {
      data.facing = typeof facing === 'string' && facing.trim() ? facing.trim() : null;
    }

    if (roadAccess !== undefined) data.roadAccess = parseBoolean(roadAccess, true);
    if (water !== undefined) data.water = parseBoolean(water, true);
    if (electricity !== undefined) data.electricity = parseBoolean(electricity, true);
    if (negotiable !== undefined) data.negotiable = parseBoolean(negotiable, true);

    if (locality !== undefined && typeof locality === 'string') {
      data.locality = locality.trim();
    }
    if (district !== undefined && typeof district === 'string') {
      data.district = district.trim();
    }

    if (lat !== undefined || lng !== undefined) {
      if (lat === undefined || lng === undefined) {
        throw ApiError.badRequest('Both lat and lng must be provided together');
      }
      const parsedLat = toFiniteNumber(lat);
      const parsedLng = toFiniteNumber(lng);
      if (!isValidLatLng(parsedLat, parsedLng)) {
        throw ApiError.badRequest('Valid numeric lat and lng are required');
      }
      data.lat = parsedLat;
      data.lng = parsedLng;
    }

    if (boundary !== undefined) {
      data.boundary = parseBoundary(boundary);
    }

    if (photos !== undefined) {
      data.photos = parsePhotos(photos);
    }

    if (
      contactPreference !== undefined &&
      typeof contactPreference === 'string' &&
      contactPreference.trim()
    ) {
      data.contactPreference = contactPreference.trim();
    }

    const updated = await prisma.property.update({
      where: { id },
      data,
      include: {
        user: { select: SAFE_USER_SELECT },
        _count: { select: { savedBy: true, inquiries: true } },
      },
    });

    if (data.status && data.status !== existing.status) {
      await syncAgentListingsCount(req.user.id);
    }

    return ApiResponse.success(res, updated, 'Property updated successfully');
  } catch (err) {
    next(err);
  }
};

// DELETE /v1/properties/:id
const deleteProperty = async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await prisma.property.findUnique({
      where: { id },
      select: { id: true, userId: true, title: true },
    });

    if (!existing) {
      throw ApiError.notFound('Property not found');
    }
    if (existing.userId !== req.user.id) {
      throw ApiError.forbidden('You can only delete your own property listings');
    }

    await prisma.property.delete({ where: { id } });
    await syncAgentListingsCount(req.user.id);

    return ApiResponse.success(
      res,
      { deleted: true, id },
      `Property "${existing.title}" deleted successfully`
    );
  } catch (err) {
    next(err);
  }
};

// POST /v1/properties/:id/save
const toggleSaveProperty = async (req, res, next) => {
  try {
    const { id: propertyId } = req.params;
    const userId = req.user.id;

    const property = await prisma.property.findUnique({
      where: { id: propertyId },
      select: { id: true, title: true },
    });
    if (!property) {
      throw ApiError.notFound('Property not found');
    }

    const existing = await prisma.savedProperty.findUnique({
      where: {
        userId_propertyId: { userId, propertyId },
      },
      select: { id: true },
    });

    if (existing) {
      await prisma.savedProperty.delete({ where: { id: existing.id } });
      return ApiResponse.success(
        res,
        { isSaved: false },
        `Removed "${property.title}" from saved properties`
      );
    }

    await prisma.savedProperty.create({
      data: { userId, propertyId },
    });

    return ApiResponse.success(
      res,
      { isSaved: true },
      `Saved "${property.title}" to saved properties`
    );
  } catch (err) {
    next(err);
  }
};

// POST /v1/properties/:id/inquiry
const createPropertyInquiry = async (req, res, next) => {
  try {
    const { id: propertyId } = req.params;
    const { type = 'CALL', message } = req.body || {};

    const normalizedType = String(type).trim().toUpperCase();
    if (!INQUIRY_TYPES.includes(normalizedType)) {
      throw ApiError.badRequest(`type must be one of ${INQUIRY_TYPES.join(', ')}`);
    }

    const property = await prisma.property.findUnique({
      where: { id: propertyId },
      select: { id: true, userId: true, title: true },
    });
    if (!property) {
      throw ApiError.notFound('Property not found');
    }

    const cleanMessage =
      typeof message === 'string' && message.trim() ? message.trim() : null;

    const inquiry = await prisma.propertyInquiry.create({
      data: {
        fromUserId: req.user.id,
        propertyId,
        type: normalizedType,
        message: cleanMessage,
      },
      include: {
        fromUser: { select: SAFE_USER_SELECT },
        property: {
          select: { id: true, title: true, type: true, price: true, locality: true },
        },
      },
    });

    if (property.userId !== req.user.id) {
      const preview =
        cleanMessage && cleanMessage.length > 50
          ? `${cleanMessage.slice(0, 50)}…`
          : cleanMessage;
      await notify({
        userId: property.userId,
        type: 'SYSTEM',
        title: 'New Property Inquiry',
        body: `${req.user.displayName} sent a ${normalizedType} inquiry for "${property.title}"${preview ? `: "${preview}"` : '.'}`,
        icon: 'home',
        actionUrl: `/properties/${property.id}`,
      });
    }

    return ApiResponse.created(res, inquiry, 'Inquiry sent successfully');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  exploreProperties,
  getMyProperties,
  getSavedProperties,
  getMyInquiries,
  getMyAgentProfile,
  listAgents,
  registerAgent,
  getMarketStats,
  getPropertyById,
  createProperty,
  updateProperty,
  deleteProperty,
  toggleSaveProperty,
  createPropertyInquiry,
};
