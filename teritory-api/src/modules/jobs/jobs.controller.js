const prisma = require('../../config/prisma');
const ApiResponse = require('../../utils/ApiResponse');
const ApiError = require('../../utils/ApiError');
const { haversineDistanceKm, getBoundingBox } = require('../../utils/geo');
const { notify } = require('../notifications/notifications.service');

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

const BUDGET_TYPES = ['DAILY', 'FIXED', 'DISCUSS'];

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

/**
 * Create a new job post.
 * POST /v1/jobs
 */
const createJob = async (req, res, next) => {
  try {
    const {
      trade,
      title = '',
      description,
      locality = '',
      lat,
      lng,
      budget,
      budgetType = 'DAILY',
      neededDate,
      photos = [],
    } = req.body;

    const parsedTrade = parseTrade(trade);
    const trimmedDescription = String(description || '').trim();
    if (!trimmedDescription) {
      throw ApiError.badRequest('description is required');
    }

    const parsedLat = parseCoordinate(lat, 'lat', -90, 90);
    const parsedLng = parseCoordinate(lng, 'lng', -180, 180);

    let parsedBudget = null;
    if (budget !== undefined && budget !== null && budget !== '') {
      parsedBudget = Number(budget);
      if (!Number.isFinite(parsedBudget) || parsedBudget < 0) {
        throw ApiError.badRequest('budget must be a non-negative number');
      }
    }

    const parsedBudgetType = String(budgetType || 'DAILY').trim().toUpperCase();
    if (!BUDGET_TYPES.includes(parsedBudgetType)) {
      throw ApiError.badRequest(
        `Invalid budgetType. Must be one of: ${BUDGET_TYPES.join(', ')}`
      );
    }

    const parsedNeededDate = neededDate ? new Date(neededDate) : new Date();
    if (isNaN(parsedNeededDate.getTime())) {
      throw ApiError.badRequest('neededDate must be a valid date');
    }

    if (!Array.isArray(photos)) {
      throw ApiError.badRequest('photos must be an array');
    }

    const job = await prisma.jobPost.create({
      data: {
        posterId: req.user.id,
        trade: parsedTrade,
        title: String(title || '').trim(),
        description: trimmedDescription,
        locality: String(locality || '').trim(),
        lat: parsedLat,
        lng: parsedLng,
        budget: parsedBudget,
        budgetType: parsedBudgetType,
        neededDate: parsedNeededDate,
        photos,
      },
      include: {
        poster: { select: SAFE_USER_SELECT },
      },
    });

    return ApiResponse.created(res, job, 'Job post created successfully');
  } catch (err) {
    next(err);
  }
};

/**
 * List open nearby job posts.
 * GET /v1/jobs/nearby
 */
const getNearbyJobs = async (req, res, next) => {
  try {
    const { lat, lng, radiusKm = 25, trade, search } = req.query;

    const centerLat = parseFloat(lat);
    const centerLng = parseFloat(lng);
    const hasCoords = Number.isFinite(centerLat) && Number.isFinite(centerLng);
    const parsedRadius = parseFloat(radiusKm);
    const radius = Number.isFinite(parsedRadius) && parsedRadius > 0 ? parsedRadius : 25;

    const where = { status: 'OPEN' };

    if (trade && String(trade).trim().toUpperCase() !== 'ALL') {
      where.trade = parseTrade(trade);
    }

    if (search && String(search).trim()) {
      const q = String(search).trim();
      const tradeToken = q.toUpperCase().replace(/\s+/g, '_');
      const matchingTrades = TRADE_CATEGORIES.filter((t) => t.includes(tradeToken));

      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { locality: { contains: q, mode: 'insensitive' } },
        ...(matchingTrades.length > 0 ? [{ trade: { in: matchingTrades } }] : []),
      ];
    }

    if (hasCoords) {
      const box = getBoundingBox(centerLat, centerLng, radius);
      where.lat = { gte: box.minLat, lte: box.maxLat };
      where.lng = { gte: box.minLng, lte: box.maxLng };
    }

    const currentUserId = req.user?.id;

    const jobs = await prisma.jobPost.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        poster: { select: SAFE_USER_SELECT },
        _count: { select: { applications: true } },
        ...(currentUserId
          ? {
              applications: {
                where: { workerId: currentUserId },
                select: { id: true, status: true },
              },
            }
          : {}),
      },
    });

    let results = jobs.map(({ _count, applications, ...job }) => {
      const hasApplied = currentUserId ? Boolean(applications && applications.length > 0) : false;
      if (!hasCoords) {
        return {
          ...job,
          applicationsCount: _count.applications,
          hasApplied,
          distanceKm: null,
        };
      }
      const rawDist = haversineDistanceKm(centerLat, centerLng, job.lat, job.lng);
      return {
        ...job,
        applicationsCount: _count.applications,
        hasApplied,
        _rawDist: rawDist,
        distanceKm: Math.round(rawDist * 10) / 10,
      };
    });

    if (hasCoords) {
      results = results
        .filter((j) => j._rawDist <= radius)
        .map(({ _rawDist, ...rest }) => rest)
        .sort(
          (a, b) =>
            a.distanceKm - b.distanceKm ||
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
    }

    return ApiResponse.success(res, results);
  } catch (err) {
    next(err);
  }
};

/**
 * Get the authenticated user's posted jobs, applied jobs, worker stats, and hirer stats.
 * GET /v1/jobs/my
 */
const getMyJobs = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Sequential queries avoid exhausting Neon's pooler under slow WAN / bursts.
    const postedJobsRaw = await prisma.jobPost.findMany({
      where: { posterId: userId },
      orderBy: { createdAt: 'desc' },
      include: {
        assignedWorker: {
          select: {
            ...SAFE_USER_SELECT,
            workerProfile: true,
          },
        },
        applications: {
          orderBy: { createdAt: 'desc' },
          include: {
            worker: {
              select: {
                ...SAFE_USER_SELECT,
                workerProfile: true,
              },
            },
          },
        },
        _count: { select: { applications: true, reviews: true } },
      },
    });

    const appliedJobsRaw = await prisma.jobApplication.findMany({
      where: { workerId: userId },
      orderBy: { createdAt: 'desc' },
      include: {
        job: {
          include: {
            poster: { select: SAFE_USER_SELECT },
            _count: { select: { applications: true } },
          },
        },
      },
    });

    const workerProfile = await prisma.workerProfile.findUnique({
      where: { userId },
    });

    const assignedGroups = await prisma.jobPost.groupBy({
      by: ['status'],
      where: {
        assignedWorkerId: userId,
        status: { in: ['ASSIGNED', 'COMPLETED'] },
      },
      _count: { _all: true },
    });
    const activeAssignedCount =
      assignedGroups.find((g) => g.status === 'ASSIGNED')?._count?._all ?? 0;
    const completedAssignedCount =
      assignedGroups.find((g) => g.status === 'COMPLETED')?._count?._all ?? 0;

    const postedJobs = postedJobsRaw.map(({ _count, ...job }) => ({
      ...job,
      applicationsCount: _count.applications,
      reviewsCount: _count.reviews,
    }));

    const appliedJobs = appliedJobsRaw.map(({ job, ...app }) => {
      const { _count, ...jobRest } = job;
      return {
        ...app,
        job: {
          ...jobRest,
          applicationsCount: _count.applications,
        },
      };
    });

    const workerStats = {
      hasWorkerProfile: Boolean(workerProfile),
      isAvailable: workerProfile ? workerProfile.isAvailable : false,
      rating: workerProfile ? workerProfile.rating : null,
      jobsCompleted: workerProfile ? workerProfile.jobsCompleted : 0,
      totalApplications: appliedJobs.length,
      pendingApplications: appliedJobs.filter((a) => a.status === 'PENDING').length,
      acceptedApplications: appliedJobs.filter((a) => a.status === 'ACCEPTED').length,
      activeAssignedJobs: activeAssignedCount,
      completedAssignedJobs: completedAssignedCount,
    };

    const hirerStats = {
      totalPosted: postedJobs.length,
      openJobs: postedJobs.filter((j) => j.status === 'OPEN').length,
      assignedJobs: postedJobs.filter((j) => j.status === 'ASSIGNED').length,
      completedJobs: postedJobs.filter((j) => j.status === 'COMPLETED').length,
      cancelledJobs: postedJobs.filter((j) => j.status === 'CANCELLED').length,
      totalApplicationsReceived: postedJobs.reduce(
        (sum, j) => sum + (j.applicationsCount || 0),
        0
      ),
    };

    return ApiResponse.success(res, {
      postedJobs,
      appliedJobs,
      workerStats,
      hirerStats,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get full job detail with applications and reviews.
 * GET /v1/jobs/:id
 */
const getJobById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const job = await prisma.jobPost.findUnique({
      where: { id },
      include: {
        poster: { select: SAFE_USER_SELECT },
        assignedWorker: {
          select: {
            ...SAFE_USER_SELECT,
            workerProfile: true,
          },
        },
        applications: {
          orderBy: { createdAt: 'desc' },
          include: {
            worker: {
              select: {
                ...SAFE_USER_SELECT,
                workerProfile: true,
              },
            },
          },
        },
        reviews: {
          orderBy: { createdAt: 'desc' },
          include: {
            reviewer: {
              select: {
                id: true,
                displayName: true,
                handle: true,
                avatarUrl: true,
              },
            },
            targetUser: {
              select: {
                id: true,
                displayName: true,
                handle: true,
                avatarUrl: true,
              },
            },
          },
        },
      },
    });

    if (!job) {
      throw ApiError.notFound('Job post not found');
    }

    const currentUserId = req.user?.id;
    const hasApplied = currentUserId
      ? job.applications.some((a) => a.workerId === currentUserId)
      : false;

    return ApiResponse.success(res, {
      ...job,
      applicationsCount: job.applications.length,
      hasApplied,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Apply to an open job post.
 * POST /v1/jobs/:id/apply
 */
const applyToJob = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { message = '' } = req.body;

    const job = await prisma.jobPost.findUnique({
      where: { id },
      select: { id: true, posterId: true, status: true, title: true, trade: true },
    });

    if (!job) {
      throw ApiError.notFound('Job post not found');
    }

    if (job.posterId === req.user.id) {
      throw ApiError.badRequest('You cannot apply to your own job post');
    }

    if (job.status !== 'OPEN') {
      throw ApiError.badRequest('This job is no longer open for applications');
    }

    const existing = await prisma.jobApplication.findUnique({
      where: { jobId_workerId: { jobId: id, workerId: req.user.id } },
    });

    if (existing) {
      throw ApiError.conflict('You have already applied to this job');
    }

    let application;
    try {
      application = await prisma.jobApplication.create({
        data: {
          jobId: id,
          workerId: req.user.id,
          message: String(message || '').trim(),
        },
        include: {
          worker: {
            select: {
              ...SAFE_USER_SELECT,
              workerProfile: true,
            },
          },
        },
      });
    } catch (err) {
      if (err.code === 'P2002') {
        throw ApiError.conflict('You have already applied to this job');
      }
      throw err;
    }

    await notify({
      userId: job.posterId,
      type: 'SYSTEM',
      title: 'New job application',
      body: `${req.user.displayName} applied for "${job.title || job.trade}".`,
      icon: 'work',
      actionUrl: `/jobs/${job.id}`,
    });

    return ApiResponse.created(res, application, 'Application submitted successfully');
  } catch (err) {
    next(err);
  }
};

/**
 * Assign a worker to an open job post (poster only).
 * PATCH /v1/jobs/:id/assign
 */
const assignWorker = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { workerId } = req.body;

    if (!workerId || typeof workerId !== 'string') {
      throw ApiError.badRequest('workerId is required');
    }

    const job = await prisma.jobPost.findUnique({
      where: { id },
      select: { id: true, posterId: true, status: true, title: true, trade: true },
    });

    if (!job) {
      throw ApiError.notFound('Job post not found');
    }

    if (job.posterId !== req.user.id) {
      throw ApiError.forbidden('Only the job poster can assign a worker');
    }

    if (job.status !== 'OPEN') {
      throw ApiError.badRequest('Only open jobs can be assigned');
    }

    // Resolve workerId whether caller passed User.id or WorkerProfile.id.
    let targetWorkerId = workerId;
    const directApp = await prisma.jobApplication.findUnique({
      where: { jobId_workerId: { jobId: id, workerId: targetWorkerId } },
      select: { id: true },
    });

    if (!directApp) {
      const workerUser = await prisma.user.findUnique({
        where: { id: workerId },
        select: { id: true },
      });
      if (!workerUser) {
        const profile = await prisma.workerProfile.findUnique({
          where: { id: workerId },
          select: { userId: true },
        });
        if (!profile) {
          throw ApiError.notFound('Worker not found');
        }
        targetWorkerId = profile.userId;
      }
    }

    if (targetWorkerId === job.posterId) {
      throw ApiError.badRequest('Cannot assign the job poster as the worker');
    }

    const updatedJob = await prisma.$transaction(async (tx) => {
      const updated = await tx.jobPost.update({
        where: { id },
        data: {
          status: 'ASSIGNED',
          assignedWorkerId: targetWorkerId,
        },
        include: {
          poster: { select: SAFE_USER_SELECT },
          assignedWorker: {
            select: {
              ...SAFE_USER_SELECT,
              workerProfile: true,
            },
          },
        },
      });

      await tx.jobApplication.updateMany({
        where: { jobId: id, workerId: targetWorkerId },
        data: { status: 'ACCEPTED' },
      });

      await tx.jobApplication.updateMany({
        where: { jobId: id, workerId: { not: targetWorkerId } },
        data: { status: 'REJECTED' },
      });

      return updated;
    }, { maxWait: 10000, timeout: 25000 });

    await notify({
      userId: targetWorkerId,
      type: 'SYSTEM',
      title: 'You have been hired!',
      body: `${req.user.displayName} assigned you to "${job.title || job.trade}".`,
      icon: 'work',
      actionUrl: `/jobs/${job.id}`,
    });

    return ApiResponse.success(res, updatedJob, 'Worker assigned successfully');
  } catch (err) {
    next(err);
  }
};

/**
 * Mark a job post as completed (poster only).
 * PATCH /v1/jobs/:id/complete
 */
const completeJob = async (req, res, next) => {
  try {
    const { id } = req.params;

    const job = await prisma.jobPost.findUnique({
      where: { id },
      select: {
        id: true,
        posterId: true,
        status: true,
        assignedWorkerId: true,
        title: true,
        trade: true,
      },
    });

    if (!job) {
      throw ApiError.notFound('Job post not found');
    }

    if (job.posterId !== req.user.id) {
      throw ApiError.forbidden('Only the job poster can mark this job as completed');
    }

    if (job.status === 'COMPLETED') {
      throw ApiError.badRequest('Job is already completed');
    }

    if (job.status === 'CANCELLED') {
      throw ApiError.badRequest('Cancelled job cannot be completed');
    }

    const updatedJob = await prisma.$transaction(async (tx) => {
      const updated = await tx.jobPost.update({
        where: { id },
        data: { status: 'COMPLETED' },
        include: {
          poster: { select: SAFE_USER_SELECT },
          assignedWorker: {
            select: {
              ...SAFE_USER_SELECT,
              workerProfile: true,
            },
          },
        },
      });

      if (job.assignedWorkerId) {
        await tx.workerProfile.updateMany({
          where: { userId: job.assignedWorkerId },
          data: { jobsCompleted: { increment: 1 } },
        });
      }

      return updated;
    }, { maxWait: 10000, timeout: 25000 });

    if (job.assignedWorkerId) {
      await notify({
        userId: job.assignedWorkerId,
        type: 'SYSTEM',
        title: 'Job marked completed',
        body: `${req.user.displayName} marked "${job.title || job.trade}" as completed.`,
        icon: 'check_circle',
        actionUrl: `/jobs/${job.id}`,
      });
    }

    return ApiResponse.success(res, updatedJob, 'Job marked as completed');
  } catch (err) {
    next(err);
  }
};

/**
 * Create a review on a completed job (poster reviews assigned worker or vice versa).
 * POST /v1/jobs/:id/review
 */
const createReview = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rating, comment = '' } = req.body;

    const numericRating = Number(rating);
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      throw ApiError.badRequest('rating must be an integer between 1 and 5');
    }

    const job = await prisma.jobPost.findUnique({
      where: { id },
      select: {
        id: true,
        posterId: true,
        assignedWorkerId: true,
        status: true,
        title: true,
        trade: true,
      },
    });

    if (!job) {
      throw ApiError.notFound('Job post not found');
    }

    if (job.status !== 'COMPLETED') {
      throw ApiError.badRequest('Reviews can only be submitted for completed jobs');
    }

    if (!job.assignedWorkerId) {
      throw ApiError.badRequest('Cannot review a job without an assigned worker');
    }

    let targetUserId;
    if (req.user.id === job.posterId) {
      targetUserId = job.assignedWorkerId;
    } else if (req.user.id === job.assignedWorkerId) {
      targetUserId = job.posterId;
    } else {
      throw ApiError.forbidden('Only the job poster or assigned worker can submit a review');
    }

    const existing = await prisma.jobReview.findUnique({
      where: { jobId_reviewerId: { jobId: id, reviewerId: req.user.id } },
      select: { id: true },
    });

    if (existing) {
      throw ApiError.conflict('You have already reviewed this job');
    }

    let review;
    try {
      review = await prisma.$transaction(async (tx) => {
        const created = await tx.jobReview.create({
          data: {
            jobId: id,
            reviewerId: req.user.id,
            targetUserId,
            rating: numericRating,
            comment: String(comment || '').trim(),
          },
          include: {
            reviewer: {
              select: {
                id: true,
                displayName: true,
                handle: true,
                avatarUrl: true,
              },
            },
            targetUser: {
              select: {
                id: true,
                displayName: true,
                handle: true,
                avatarUrl: true,
              },
            },
          },
        });

        const aggregate = await tx.jobReview.aggregate({
          where: { targetUserId },
          _avg: { rating: true },
        });

        if (aggregate._avg.rating !== null) {
          const avgRating = Math.round(aggregate._avg.rating * 100) / 100;
          await tx.workerProfile.updateMany({
            where: { userId: targetUserId },
            data: { rating: avgRating },
          });
        }

        return created;
      }, { maxWait: 10000, timeout: 25000 });
    } catch (err) {
      if (err.code === 'P2002') {
        throw ApiError.conflict('You have already reviewed this job');
      }
      throw err;
    }

    await notify({
      userId: targetUserId,
      type: 'SYSTEM',
      title: 'New job review received',
      body: `${req.user.displayName} left a ${numericRating}-star review for "${job.title || job.trade}".`,
      icon: 'star',
      actionUrl: `/jobs/${job.id}`,
    });

    return ApiResponse.created(res, review, 'Review submitted successfully');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createJob,
  getNearbyJobs,
  getMyJobs,
  getJobById,
  applyToJob,
  assignWorker,
  completeJob,
  createReview,
};
