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

const CONSTRUCTION_CATEGORIES = new Set([
  'BUILDING_CONTRACTOR',
  'CONCRETE',
  'STEEL',
  'EARTHWORK',
  'JCB_EXCAVATOR',
  'TIPPER_LORRY',
  'SOIL_SAND_GRAVEL',
  'BRICK_BLOCK',
  'CEMENT_MATERIALS',
  'CARPENTRY',
  'PLUMBING_CONTRACTOR',
  'ELECTRICAL_CONTRACTOR',
  'PAINTING_CONTRACTOR',
  'TILE_GRANITE',
  'WELDING_FAB',
  'ALUMINIUM_GLASS',
  'ROOFING',
  'CRANE_LIFTING',
  'SURVEYOR_ARCHITECT',
  'WORKFORCE_SUPPLIER',
]);

const PROJECT_STATUSES = new Set(['PLANNING', 'ACTIVE', 'COMPLETED']);
const MILESTONE_STATUSES = new Set(['PENDING', 'IN_PROGRESS', 'COMPLETED']);
const MILESTONE_CYCLE = {
  PENDING: 'IN_PROGRESS',
  IN_PROGRESS: 'COMPLETED',
  COMPLETED: 'PENDING',
};

const DEFAULT_MILESTONES = [
  'Foundation',
  'Walls',
  'Roof',
  'Finishing',
  'Handover',
];

const parseCoords = (rawLat, rawLng, { required = false } = {}) => {
  const hasLat = rawLat !== undefined && rawLat !== null && rawLat !== '';
  const hasLng = rawLng !== undefined && rawLng !== null && rawLng !== '';

  if (!hasLat && !hasLng) {
    if (required) {
      throw ApiError.badRequest('lat and lng are required');
    }
    return null;
  }

  const lat = Number(rawLat);
  const lng = Number(rawLng);

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    throw ApiError.badRequest('Valid lat (-90..90) and lng (-180..180) are required');
  }

  return { lat, lng };
};

const parseEnum = (value, allowedSet, fieldName) => {
  const normalized = String(value || '').trim().toUpperCase();
  if (!allowedSet.has(normalized)) {
    throw ApiError.badRequest(
      `${fieldName} must be one of: ${Array.from(allowedSet).join(', ')}`,
    );
  }
  return normalized;
};

const parseOptionalDate = (value, fieldName = 'date') => {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw ApiError.badRequest(`Invalid ${fieldName}`);
  }
  return parsed;
};

const parseGeoQuery = (query) => {
  const coords = parseCoords(query.lat, query.lng, { required: false });
  if (!coords) {
    return { hasCoords: false, centerLat: null, centerLng: null, radiusKm: null, box: null };
  }

  const rawRadius = Number(query.radiusKm);
  const radiusKm =
    Number.isFinite(rawRadius) && rawRadius > 0 ? Math.min(rawRadius, 500) : 50;

  return {
    hasCoords: true,
    centerLat: coords.lat,
    centerLng: coords.lng,
    radiusKm,
    box: getBoundingBox(coords.lat, coords.lng, radiusKm),
  };
};

const filterByHaversine = (items, geo, getCoords) => {
  if (!geo.hasCoords) {
    return items.map((item) => ({ ...item, distanceKm: null }));
  }

  return items
    .map((item) => {
      const { lat, lng } = getCoords(item);
      const km = haversineDistanceKm(geo.centerLat, geo.centerLng, lat, lng);
      return {
        item,
        rawKm: km,
        distanceKm: Math.round(km * 10) / 10,
      };
    })
    .filter((entry) => entry.rawKm <= geo.radiusKm)
    .sort((a, b) => a.rawKm - b.rawKm)
    .map(({ item, distanceKm }) => ({ ...item, distanceKm }));
};

const requireProviderForUser = async (userId) => {
  const provider = await prisma.constructionProvider.findUnique({
    where: { userId },
  });
  if (!provider) {
    throw ApiError.forbidden('Register as a construction provider first');
  }
  return provider;
};

const requireOwnedProject = async (projectId, userId) => {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
  });
  if (!project) {
    throw ApiError.notFound('Project not found');
  }
  if (project.userId !== userId) {
    throw ApiError.forbidden('You do not have permission to modify this project');
  }
  return project;
};

const withTotalSpent = (project) => {
  const totalSpent = (project.expenses || []).reduce(
    (sum, expense) => sum + (Number(expense.amount) || 0),
    0,
  );
  return {
    ...project,
    totalSpent: Math.round(totalSpent * 100) / 100,
  };
};

// ─── PROVIDERS ───────────────────────────────────────────────────────

const registerProvider = async (req, res, next) => {
  try {
    const {
      companyName,
      type,
      services,
      description,
      locality,
      gallery,
      lat,
      lng,
    } = req.body;

    const trimmedCompany = String(companyName || '').trim();
    if (!trimmedCompany) {
      throw ApiError.badRequest('companyName is required');
    }

    const validType = parseEnum(type, CONSTRUCTION_CATEGORIES, 'type');
    const coords = parseCoords(lat, lng, { required: true });

    const normalizedServices = Array.isArray(services) ? services : undefined;
    const normalizedGallery = Array.isArray(gallery) ? gallery : undefined;
    const normalizedDescription =
      description !== undefined ? String(description).trim() : undefined;
    const normalizedLocality =
      locality !== undefined ? String(locality).trim() : undefined;

    const provider = await prisma.constructionProvider.upsert({
      where: { userId: req.user.id },
      create: {
        userId: req.user.id,
        companyName: trimmedCompany,
        type: validType,
        services: normalizedServices ?? [],
        description: normalizedDescription ?? '',
        locality: normalizedLocality ?? '',
        gallery: normalizedGallery ?? [],
        lat: coords.lat,
        lng: coords.lng,
      },
      update: {
        companyName: trimmedCompany,
        type: validType,
        lat: coords.lat,
        lng: coords.lng,
        ...(normalizedServices !== undefined && { services: normalizedServices }),
        ...(normalizedDescription !== undefined && { description: normalizedDescription }),
        ...(normalizedLocality !== undefined && { locality: normalizedLocality }),
        ...(normalizedGallery !== undefined && { gallery: normalizedGallery }),
      },
      include: {
        user: { select: SAFE_USER_SELECT },
      },
    });

    return ApiResponse.created(
      res,
      provider,
      'Construction provider registered successfully',
    );
  } catch (err) {
    next(err);
  }
};

const getMyProvider = async (req, res, next) => {
  try {
    const provider = await prisma.constructionProvider.findUnique({
      where: { userId: req.user.id },
      include: {
        user: { select: SAFE_USER_SELECT },
        equipment: { orderBy: { createdAt: 'desc' } },
        materials: { orderBy: { createdAt: 'desc' } },
      },
    });

    return ApiResponse.success(res, provider);
  } catch (err) {
    next(err);
  }
};

const getNearbyProviders = async (req, res, next) => {
  try {
    const { category, type, search, q: queryText, sort = 'nearest' } = req.query;
    const catFilter = category || type;
    const searchStr = search || queryText;
    const geo = parseGeoQuery(req.query);

    const where = {};
    if (catFilter && String(catFilter).trim() && String(catFilter).trim().toUpperCase() !== 'ALL') {
      where.type = parseEnum(catFilter, CONSTRUCTION_CATEGORIES, 'category');
    }

    const q = String(searchStr || '').trim();
    if (q) {
      where.OR = [
        { companyName: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { locality: { contains: q, mode: 'insensitive' } },
      ];
    }

    if (geo.hasCoords) {
      where.lat = { gte: geo.box.minLat, lte: geo.box.maxLat };
      where.lng = { gte: geo.box.minLng, lte: geo.box.maxLng };
    }

    const providers = await prisma.constructionProvider.findMany({
      where,
      include: {
        user: { select: SAFE_USER_SELECT },
        _count: {
          select: {
            equipment: true,
            materials: true,
          },
        },
      },
    });

    const filtered = filterByHaversine(providers, geo, (p) => ({
      lat: p.lat,
      lng: p.lng,
    }));

    const sortMode = String(sort || 'nearest').trim().toLowerCase();
    if (sortMode === 'rating') {
      filtered.sort(
        (a, b) =>
          b.rating - a.rating ||
          (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity),
      );
    } else if (sortMode === 'projects') {
      filtered.sort(
        (a, b) =>
          b.projectsCompleted - a.projectsCompleted ||
          (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity),
      );
    } else if (!geo.hasCoords) {
      filtered.sort((a, b) => b.rating - a.rating);
    }

    return ApiResponse.success(res, filtered);
  } catch (err) {
    next(err);
  }
};

const getProviderById = async (req, res, next) => {
  try {
    const provider = await prisma.constructionProvider.findUnique({
      where: { id: req.params.id },
      include: {
        user: { select: SAFE_USER_SELECT },
        equipment: { orderBy: { createdAt: 'desc' } },
        materials: { orderBy: { createdAt: 'desc' } },
        _count: {
          select: {
            equipment: true,
            materials: true,
            quotes: true,
          },
        },
      },
    });

    if (!provider) {
      throw ApiError.notFound('Construction provider not found');
    }

    return ApiResponse.success(res, provider);
  } catch (err) {
    next(err);
  }
};

// ─── EQUIPMENT & MATERIALS ───────────────────────────────────────────

const addEquipment = async (req, res, next) => {
  try {
    const provider = await requireProviderForUser(req.user.id);
    const { name, category, rateType, rate, description, isAvailable } = req.body;

    const trimmedName = String(name || '').trim();
    const trimmedCategory = String(category || '').trim();
    if (!trimmedName || !trimmedCategory) {
      throw ApiError.badRequest('name and category are required');
    }

    const parsedRate = Number(rate);
    if (!Number.isFinite(parsedRate) || parsedRate < 0) {
      throw ApiError.badRequest('rate must be a non-negative number');
    }

    const equipment = await prisma.equipmentListing.create({
      data: {
        providerId: provider.id,
        name: trimmedName,
        category: trimmedCategory,
        rateType: rateType ? String(rateType).trim() : 'HOURLY',
        rate: parsedRate,
        description: description ? String(description).trim() : '',
        isAvailable: isAvailable !== undefined ? Boolean(isAvailable) : true,
      },
    });

    return ApiResponse.created(res, equipment, 'Equipment listing added');
  } catch (err) {
    next(err);
  }
};

const getNearbyEquipment = async (req, res, next) => {
  try {
    const { category, search, q: queryText } = req.query;
    const geo = parseGeoQuery(req.query);

    const where = { isAvailable: true };

    const cat = String(category || '').trim();
    if (cat && cat.toUpperCase() !== 'ALL') {
      where.category = { contains: cat, mode: 'insensitive' };
    }

    const q = String(search || queryText || '').trim();
    if (q) {
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { category: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
      ];
    }

    if (geo.hasCoords) {
      where.provider = {
        lat: { gte: geo.box.minLat, lte: geo.box.maxLat },
        lng: { gte: geo.box.minLng, lte: geo.box.maxLng },
      };
    }

    const listings = await prisma.equipmentListing.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        provider: {
          include: {
            user: { select: SAFE_USER_SELECT },
          },
        },
      },
    });

    const results = filterByHaversine(listings, geo, (item) => ({
      lat: item.provider.lat,
      lng: item.provider.lng,
    }));

    return ApiResponse.success(res, results);
  } catch (err) {
    next(err);
  }
};

const addMaterial = async (req, res, next) => {
  try {
    const provider = await requireProviderForUser(req.user.id);
    const { name, category, unitPrice, unit, minOrder, deliveryAvailable } = req.body;

    const trimmedName = String(name || '').trim();
    const trimmedCategory = String(category || '').trim();
    if (!trimmedName || !trimmedCategory) {
      throw ApiError.badRequest('name and category are required');
    }

    const parsedPrice = Number(unitPrice);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      throw ApiError.badRequest('unitPrice must be a non-negative number');
    }

    const material = await prisma.materialListing.create({
      data: {
        providerId: provider.id,
        name: trimmedName,
        category: trimmedCategory,
        unitPrice: parsedPrice,
        unit: unit ? String(unit).trim() : 'unit',
        minOrder: minOrder ? String(minOrder).trim() : '1 load',
        deliveryAvailable:
          deliveryAvailable !== undefined ? Boolean(deliveryAvailable) : true,
      },
    });

    return ApiResponse.created(res, material, 'Material listing added');
  } catch (err) {
    next(err);
  }
};

const getNearbyMaterials = async (req, res, next) => {
  try {
    const { category, search, q: queryText } = req.query;
    const geo = parseGeoQuery(req.query);

    const where = {};

    const cat = String(category || '').trim();
    if (cat && cat.toUpperCase() !== 'ALL') {
      where.category = { contains: cat, mode: 'insensitive' };
    }

    const q = String(search || queryText || '').trim();
    if (q) {
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { category: { contains: q, mode: 'insensitive' } },
      ];
    }

    if (geo.hasCoords) {
      where.provider = {
        lat: { gte: geo.box.minLat, lte: geo.box.maxLat },
        lng: { gte: geo.box.minLng, lte: geo.box.maxLng },
      };
    }

    const listings = await prisma.materialListing.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        provider: {
          include: {
            user: { select: SAFE_USER_SELECT },
          },
        },
      },
    });

    const results = filterByHaversine(listings, geo, (item) => ({
      lat: item.provider.lat,
      lng: item.provider.lng,
    }));

    return ApiResponse.success(res, results);
  } catch (err) {
    next(err);
  }
};

// ─── REQUIREMENTS & QUOTES ───────────────────────────────────────────

const createRequirement = async (req, res, next) => {
  try {
    const {
      category,
      subType,
      description,
      locality,
      lat,
      lng,
      budgetMin,
      budgetMax,
      timeline,
      photos,
    } = req.body;

    const validCategory = parseEnum(category, CONSTRUCTION_CATEGORIES, 'category');
    const trimmedDescription = String(description || '').trim();
    if (!trimmedDescription) {
      throw ApiError.badRequest('description is required');
    }

    const coords = parseCoords(lat, lng, { required: true });

    let parsedBudgetMin = null;
    if (budgetMin !== undefined && budgetMin !== null && budgetMin !== '') {
      parsedBudgetMin = Number(budgetMin);
      if (!Number.isFinite(parsedBudgetMin) || parsedBudgetMin < 0) {
        throw ApiError.badRequest('budgetMin must be a non-negative number');
      }
    }

    let parsedBudgetMax = null;
    if (budgetMax !== undefined && budgetMax !== null && budgetMax !== '') {
      parsedBudgetMax = Number(budgetMax);
      if (!Number.isFinite(parsedBudgetMax) || parsedBudgetMax < 0) {
        throw ApiError.badRequest('budgetMax must be a non-negative number');
      }
    }

    if (
      parsedBudgetMin !== null &&
      parsedBudgetMax !== null &&
      parsedBudgetMin > parsedBudgetMax
    ) {
      throw ApiError.badRequest('budgetMin cannot exceed budgetMax');
    }

    const post = await prisma.constructionPost.create({
      data: {
        posterId: req.user.id,
        category: validCategory,
        subType: subType ? String(subType).trim() : '',
        description: trimmedDescription,
        locality: locality ? String(locality).trim() : '',
        lat: coords.lat,
        lng: coords.lng,
        budgetMin: parsedBudgetMin,
        budgetMax: parsedBudgetMax,
        timeline: timeline ? String(timeline).trim() : 'This week',
        photos: Array.isArray(photos) ? photos : [],
      },
      include: {
        poster: { select: SAFE_USER_SELECT },
        _count: { select: { quotes: true } },
      },
    });

    return ApiResponse.created(
      res,
      { ...post, quoteCount: post._count.quotes },
      'Requirement posted successfully',
    );
  } catch (err) {
    next(err);
  }
};

const getNearbyRequirements = async (req, res, next) => {
  try {
    const { category, search } = req.query;
    const geo = parseGeoQuery(req.query);

    const where = {
      status: { in: ['OPEN', 'QUOTED'] },
    };

    if (category && String(category).trim() && String(category).trim().toUpperCase() !== 'ALL') {
      where.category = parseEnum(category, CONSTRUCTION_CATEGORIES, 'category');
    }

    const q = String(search || '').trim();
    if (q) {
      where.OR = [
        { description: { contains: q, mode: 'insensitive' } },
        { subType: { contains: q, mode: 'insensitive' } },
        { locality: { contains: q, mode: 'insensitive' } },
      ];
    }

    if (geo.hasCoords) {
      where.lat = { gte: geo.box.minLat, lte: geo.box.maxLat };
      where.lng = { gte: geo.box.minLng, lte: geo.box.maxLng };
    }

    const posts = await prisma.constructionPost.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        poster: { select: SAFE_USER_SELECT },
        _count: { select: { quotes: true } },
      },
    });

    const filtered = filterByHaversine(posts, geo, (p) => ({
      lat: p.lat,
      lng: p.lng,
    })).map((post) => ({
      ...post,
      quoteCount: post._count.quotes,
    }));

    return ApiResponse.success(res, filtered);
  } catch (err) {
    next(err);
  }
};

const getMyRequirements = async (req, res, next) => {
  try {
    const [posted, provider] = await Promise.all([
      prisma.constructionPost.findMany({
        where: { posterId: req.user.id },
        orderBy: { createdAt: 'desc' },
        include: {
          quotes: {
            orderBy: { createdAt: 'desc' },
            include: {
              provider: {
                include: {
                  user: { select: SAFE_USER_SELECT },
                },
              },
            },
          },
          _count: { select: { quotes: true } },
        },
      }),
      prisma.constructionProvider.findUnique({
        where: { userId: req.user.id },
        select: { id: true },
      }),
    ]);

    const submittedQuotes = provider
      ? await prisma.constructionQuote.findMany({
          where: { providerId: provider.id },
          orderBy: { createdAt: 'desc' },
          include: {
            post: {
              include: {
                poster: { select: SAFE_USER_SELECT },
                _count: { select: { quotes: true } },
              },
            },
          },
        })
      : [];

    return ApiResponse.success(res, {
      posted: posted.map((post) => ({
        ...post,
        quoteCount: post._count.quotes,
      })),
      submittedQuotes,
    });
  } catch (err) {
    next(err);
  }
};

const submitQuote = async (req, res, next) => {
  try {
    const provider = await requireProviderForUser(req.user.id);
    const { id: postId } = req.params;
    const { amount, notes } = req.body;

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      throw ApiError.badRequest('amount must be a positive number');
    }

    const post = await prisma.constructionPost.findUnique({
      where: { id: postId },
    });
    if (!post) {
      throw ApiError.notFound('Requirement post not found');
    }

    if (post.posterId === req.user.id) {
      throw ApiError.badRequest('You cannot submit a quote on your own requirement');
    }

    if (!['OPEN', 'QUOTED'].includes(post.status)) {
      throw ApiError.badRequest('This requirement is no longer accepting quotes');
    }

    const existing = await prisma.constructionQuote.findUnique({
      where: {
        postId_providerId: {
          postId: post.id,
          providerId: provider.id,
        },
      },
    });
    if (existing) {
      throw ApiError.conflict('You have already submitted a quote for this requirement');
    }

    const quote = await prisma.$transaction(async (tx) => {
      const createdQuote = await tx.constructionQuote.create({
        data: {
          postId: post.id,
          providerId: provider.id,
          amount: parsedAmount,
          notes: notes ? String(notes).trim() : '',
        },
        include: {
          provider: {
            include: {
              user: { select: SAFE_USER_SELECT },
            },
          },
        },
      });

      if (post.status === 'OPEN') {
        await tx.constructionPost.update({
          where: { id: post.id },
          data: { status: 'QUOTED' },
        });
      }

      return createdQuote;
    }, { maxWait: 10000, timeout: 25000 });

    await notify({
      userId: post.posterId,
      type: 'SYSTEM',
      title: 'New construction quote',
      body: `${provider.companyName} quoted ₹${parsedAmount} for your ${post.category} requirement.`,
      icon: 'construction',
      actionUrl: `/construction/requirements/${post.id}`,
    });

    return ApiResponse.created(res, quote, 'Quote submitted successfully');
  } catch (err) {
    next(err);
  }
};

const acceptQuote = async (req, res, next) => {
  try {
    const { quoteId } = req.params;

    const quote = await prisma.constructionQuote.findUnique({
      where: { id: quoteId },
      include: {
        post: true,
        provider: {
          select: {
            id: true,
            userId: true,
            companyName: true,
          },
        },
      },
    });

    if (!quote) {
      throw ApiError.notFound('Quote not found');
    }

    if (quote.post.posterId !== req.user.id) {
      throw ApiError.forbidden('Only the requirement owner can accept a quote');
    }

    if (quote.post.status === 'ASSIGNED' || quote.post.status === 'COMPLETED') {
      throw ApiError.badRequest('A quote has already been accepted for this requirement');
    }

    if (quote.status !== 'PENDING') {
      throw ApiError.badRequest('Quote is no longer pending');
    }

    const acceptedQuote = await prisma.$transaction(async (tx) => {
      const updated = await tx.constructionQuote.update({
        where: { id: quote.id },
        data: { status: 'ACCEPTED' },
        include: {
          provider: {
            include: {
              user: { select: SAFE_USER_SELECT },
            },
          },
          post: true,
        },
      });

      await tx.constructionQuote.updateMany({
        where: {
          postId: quote.postId,
          id: { not: quote.id },
        },
        data: { status: 'REJECTED' },
      });

      await tx.constructionPost.update({
        where: { id: quote.postId },
        data: { status: 'ASSIGNED' },
      });

      return updated;
    }, { maxWait: 10000, timeout: 25000 });

    await notify({
      userId: quote.provider.userId,
      type: 'SYSTEM',
      title: 'Quote accepted',
      body: `Your quote for ${quote.post.category} was accepted!`,
      icon: 'construction',
      actionUrl: `/construction/requirements/${quote.postId}`,
    });

    return ApiResponse.success(res, acceptedQuote, 'Quote accepted');
  } catch (err) {
    next(err);
  }
};

// ─── PROJECT TRACKER ─────────────────────────────────────────────────

const createProject = async (req, res, next) => {
  try {
    const {
      name,
      description,
      locality,
      lat,
      lng,
      status,
      seedMilestones,
      seedDefaultMilestones,
      withDefaultMilestones,
      milestones,
    } = req.body;

    const trimmedName = String(name || '').trim();
    if (!trimmedName) {
      throw ApiError.badRequest('name is required');
    }

    const coords = parseCoords(lat, lng, { required: true });
    const validStatus =
      status !== undefined
        ? parseEnum(status, PROJECT_STATUSES, 'status')
        : 'ACTIVE';

    const shouldSeedDefaults =
      seedMilestones !== false &&
      seedDefaultMilestones !== false &&
      withDefaultMilestones !== false;

    const project = await prisma.$transaction(async (tx) => {
      const created = await tx.project.create({
        data: {
          userId: req.user.id,
          name: trimmedName,
          description: description ? String(description).trim() : '',
          locality: locality ? String(locality).trim() : '',
          lat: coords.lat,
          lng: coords.lng,
          status: validStatus,
        },
      });

      let milestoneRows = [];
      if (Array.isArray(milestones) && milestones.length > 0) {
        milestoneRows = milestones
          .map((m, idx) => ({
            projectId: created.id,
            title: String(typeof m === 'string' ? m : m?.title || '').trim(),
            status:
              typeof m === 'object' && m?.status
                ? parseEnum(m.status, MILESTONE_STATUSES, 'milestone.status')
                : 'PENDING',
            notes: typeof m === 'object' && m?.notes ? String(m.notes).trim() : '',
            orderIndex:
              typeof m === 'object' && Number.isInteger(m?.orderIndex)
                ? m.orderIndex
                : idx,
          }))
          .filter((m) => m.title.length > 0);
      } else if (shouldSeedDefaults) {
        milestoneRows = DEFAULT_MILESTONES.map((title, idx) => ({
          projectId: created.id,
          title,
          orderIndex: idx,
        }));
      }

      if (milestoneRows.length > 0) {
        await tx.projectMilestone.createMany({ data: milestoneRows });
      }

      return tx.project.findUnique({
        where: { id: created.id },
        include: {
          milestones: { orderBy: { orderIndex: 'asc' } },
          expenses: { orderBy: { date: 'desc' } },
        },
      });
    }, { maxWait: 10000, timeout: 25000 });

    return ApiResponse.created(
      res,
      withTotalSpent(project),
      'Project created successfully',
    );
  } catch (err) {
    next(err);
  }
};

const getMyProjects = async (req, res, next) => {
  try {
    const projects = await prisma.project.findMany({
      where: { userId: req.user.id },
      orderBy: { updatedAt: 'desc' },
      include: {
        milestones: { orderBy: { orderIndex: 'asc' } },
        expenses: { orderBy: { date: 'desc' } },
      },
    });

    return ApiResponse.success(res, projects.map(withTotalSpent));
  } catch (err) {
    next(err);
  }
};

const updateProject = async (req, res, next) => {
  try {
    const project = await requireOwnedProject(req.params.id, req.user.id);
    const { name, description, status } = req.body;

    const data = {};
    if (name !== undefined) {
      const trimmedName = String(name || '').trim();
      if (!trimmedName) {
        throw ApiError.badRequest('name cannot be empty');
      }
      data.name = trimmedName;
    }
    if (description !== undefined) {
      data.description = String(description).trim();
    }
    if (status !== undefined) {
      data.status = parseEnum(status, PROJECT_STATUSES, 'status');
    }

    const updated = await prisma.project.update({
      where: { id: project.id },
      data,
      include: {
        milestones: { orderBy: { orderIndex: 'asc' } },
        expenses: { orderBy: { date: 'desc' } },
      },
    });

    return ApiResponse.success(res, withTotalSpent(updated), 'Project updated');
  } catch (err) {
    next(err);
  }
};

const addMilestone = async (req, res, next) => {
  try {
    const project = await requireOwnedProject(req.params.id, req.user.id);
    const { title, status, date, notes, photos, orderIndex } = req.body;

    const trimmedTitle = String(title || '').trim();
    if (!trimmedTitle) {
      throw ApiError.badRequest('title is required');
    }

    const validStatus =
      status !== undefined
        ? parseEnum(status, MILESTONE_STATUSES, 'status')
        : 'PENDING';
    const parsedDate = parseOptionalDate(date, 'date');

    let resolvedOrderIndex = Number.isInteger(orderIndex) ? orderIndex : null;
    if (resolvedOrderIndex === null) {
      const agg = await prisma.projectMilestone.aggregate({
        where: { projectId: project.id },
        _max: { orderIndex: true },
      });
      resolvedOrderIndex =
        agg._max.orderIndex !== null ? agg._max.orderIndex + 1 : 0;
    }

    const [milestone] = await prisma.$transaction([
      prisma.projectMilestone.create({
        data: {
          projectId: project.id,
          title: trimmedTitle,
          status: validStatus,
          date: parsedDate ?? null,
          notes: notes ? String(notes).trim() : '',
          photos: Array.isArray(photos) ? photos : [],
          orderIndex: resolvedOrderIndex,
        },
      }),
      prisma.project.update({
        where: { id: project.id },
        data: { updatedAt: new Date() },
      }),
    ]);

    return ApiResponse.created(res, milestone, 'Milestone added');
  } catch (err) {
    next(err);
  }
};

const updateMilestone = async (req, res, next) => {
  try {
    const project = await requireOwnedProject(req.params.id, req.user.id);
    const { milestoneId } = req.params;

    const milestone = await prisma.projectMilestone.findUnique({
      where: { id: milestoneId },
    });
    if (!milestone || milestone.projectId !== project.id) {
      throw ApiError.notFound('Project milestone not found');
    }

    const { status, notes, date, title, photos } = req.body;
    const data = {};

    if (status !== undefined) {
      data.status = parseEnum(status, MILESTONE_STATUSES, 'status');
    } else if (
      notes === undefined &&
      date === undefined &&
      title === undefined &&
      photos === undefined
    ) {
      data.status = MILESTONE_CYCLE[milestone.status] || 'PENDING';
    }

    if (title !== undefined) {
      const trimmedTitle = String(title || '').trim();
      if (!trimmedTitle) {
        throw ApiError.badRequest('title cannot be empty');
      }
      data.title = trimmedTitle;
    }

    if (notes !== undefined) {
      data.notes = String(notes).trim();
    }

    if (date !== undefined) {
      data.date = parseOptionalDate(date, 'date');
    }

    if (photos !== undefined) {
      if (!Array.isArray(photos)) {
        throw ApiError.badRequest('photos must be an array');
      }
      data.photos = photos;
    }

    const [updated] = await prisma.$transaction([
      prisma.projectMilestone.update({
        where: { id: milestone.id },
        data,
      }),
      prisma.project.update({
        where: { id: project.id },
        data: { updatedAt: new Date() },
      }),
    ]);

    return ApiResponse.success(res, updated, 'Milestone updated');
  } catch (err) {
    next(err);
  }
};

const addExpense = async (req, res, next) => {
  try {
    const project = await requireOwnedProject(req.params.id, req.user.id);
    const { description, amount, category, date } = req.body;

    const trimmedDescription = String(description || '').trim();
    if (!trimmedDescription) {
      throw ApiError.badRequest('description is required');
    }

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount < 0) {
      throw ApiError.badRequest('amount must be a non-negative number');
    }

    const parsedDate = parseOptionalDate(date, 'date');
    if (parsedDate === null) {
      throw ApiError.badRequest('Invalid date');
    }

    const [expense] = await prisma.$transaction([
      prisma.projectExpense.create({
        data: {
          projectId: project.id,
          description: trimmedDescription,
          amount: parsedAmount,
          category: category ? String(category).trim() : 'Materials',
          ...(parsedDate !== undefined && { date: parsedDate }),
        },
      }),
      prisma.project.update({
        where: { id: project.id },
        data: { updatedAt: new Date() },
      }),
    ]);

    return ApiResponse.created(res, expense, 'Expense added');
  } catch (err) {
    next(err);
  }
};

const deleteExpense = async (req, res, next) => {
  try {
    const project = await requireOwnedProject(req.params.id, req.user.id);
    const { expenseId } = req.params;

    const expense = await prisma.projectExpense.findUnique({
      where: { id: expenseId },
    });
    if (!expense || expense.projectId !== project.id) {
      throw ApiError.notFound('Project expense not found');
    }

    await prisma.$transaction([
      prisma.projectExpense.delete({
        where: { id: expense.id },
      }),
      prisma.project.update({
        where: { id: project.id },
        data: { updatedAt: new Date() },
      }),
    ]);

    return ApiResponse.success(
      res,
      { deleted: true, id: expense.id },
      'Expense deleted',
    );
  } catch (err) {
    next(err);
  }
};

const deleteEquipment = async (req, res, next) => {
  try {
    const item = await prisma.equipmentListing.findUnique({
      where: { id: req.params.id },
      include: { provider: { select: { userId: true } } },
    });
    if (!item) {
      throw ApiError.notFound('Equipment listing not found');
    }
    if (item.provider.userId !== req.user.id) {
      throw ApiError.forbidden('You do not own this equipment listing');
    }
    await prisma.equipmentListing.delete({ where: { id: item.id } });
    return ApiResponse.success(res, { deleted: true, id: item.id }, 'Equipment deleted');
  } catch (err) {
    next(err);
  }
};

const deleteMaterial = async (req, res, next) => {
  try {
    const item = await prisma.materialListing.findUnique({
      where: { id: req.params.id },
      include: { provider: { select: { userId: true } } },
    });
    if (!item) {
      throw ApiError.notFound('Material listing not found');
    }
    if (item.provider.userId !== req.user.id) {
      throw ApiError.forbidden('You do not own this material listing');
    }
    await prisma.materialListing.delete({ where: { id: item.id } });
    return ApiResponse.success(res, { deleted: true, id: item.id }, 'Material deleted');
  } catch (err) {
    next(err);
  }
};

const getRequirementById = async (req, res, next) => {
  try {
    const post = await prisma.constructionPost.findUnique({
      where: { id: req.params.id },
      include: {
        poster: { select: SAFE_USER_SELECT },
        quotes: {
          orderBy: { createdAt: 'desc' },
          include: {
            provider: {
              include: {
                user: { select: SAFE_USER_SELECT },
              },
            },
          },
        },
        _count: { select: { quotes: true } },
      },
    });
    if (!post) {
      throw ApiError.notFound('Requirement post not found');
    }
    return ApiResponse.success(res, { ...post, quoteCount: post._count.quotes });
  } catch (err) {
    next(err);
  }
};

const getProjectById = async (req, res, next) => {
  try {
    const project = await prisma.project.findUnique({
      where: { id: req.params.id },
      include: {
        milestones: { orderBy: { orderIndex: 'asc' } },
        expenses: { orderBy: { date: 'desc' } },
      },
    });
    if (!project) {
      throw ApiError.notFound('Project not found');
    }
    if (project.userId !== req.user.id) {
      throw ApiError.forbidden('You do not have permission to view this project');
    }
    return ApiResponse.success(res, withTotalSpent(project));
  } catch (err) {
    next(err);
  }
};

module.exports = {
  registerProvider,
  getMyProvider,
  getNearbyProviders,
  getProviderById,
  addEquipment,
  getNearbyEquipment,
  deleteEquipment,
  addMaterial,
  getNearbyMaterials,
  deleteMaterial,
  createRequirement,
  getNearbyRequirements,
  getMyRequirements,
  getRequirementById,
  submitQuote,
  acceptQuote,
  createProject,
  getMyProjects,
  getProjectById,
  updateProject,
  addMilestone,
  updateMilestone,
  addExpense,
  deleteExpense,
};
