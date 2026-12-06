const prisma = require('../../config/prisma');
const ApiResponse = require('../../utils/ApiResponse');
const ApiError = require('../../utils/ApiError');
const { haversineDistanceKm } = require('../../utils/geo');
const {
  MED_FACILITY_TYPES,
  MED_SPECIALTIES,
  MED_BOOKING_MODES,
  MED_SESSION_PERIODS,
  ACTIVE_APPOINTMENT_STATUSES,
  SAFE_USER_SELECT,
  matchSpecialtiesFromQuery,
  parseCoords,
  parseGeoQuery,
  parseNumber,
  parseRequiredString,
  parseOptionalString,
  parseBooleanFlag,
  parseEnum,
  parseTimeHHmm,
  parseDateYYYYMMDD,
  parseTransportMode,
  parseStringArray,
  emitMedEvent,
} = require('./med.validation');
const {
  DEFAULT_TIMEZONE,
  parseTimeToMinutes,
  getLocalDateParts,
  generateDoctorSlotsForDate,
} = require('./med.slotEngine');
const {
  computeMultiModalEta,
  etaForTransport,
  fetchRoadRouteEta,
} = require('./med.etaService');

const STATUS_PRIORITY = Object.freeze({
  OPEN_NOW: 0,
  OPEN_24X7: 1,
  CLOSING_SOON: 2,
  ON_BREAK: 3,
  OPENS_LATER: 4,
  CLOSED_TODAY: 5,
});

const OPEN_STATUS_SET = new Set(['OPEN_NOW', 'OPEN_24X7', 'CLOSING_SOON']);

function defaultSchedulesForFacility(is24x7, slotDurationMin = 15) {
  const rules = [];
  if (is24x7) {
    for (let day = 0; day <= 6; day += 1) {
      rules.push({
        dayOfWeek: day,
        session: 'MORNING',
        startTime: '00:00',
        endTime: '23:59',
        slotDurationMin,
        maxTokens: 80,
        isActive: true,
      });
    }
    return rules;
  }

  for (let day = 1; day <= 6; day += 1) {
    rules.push(
      {
        dayOfWeek: day,
        session: 'MORNING',
        startTime: '09:30',
        endTime: '13:00',
        slotDurationMin,
        maxTokens: 25,
        isActive: true,
      },
      {
        dayOfWeek: day,
        session: 'EVENING',
        startTime: '16:30',
        endTime: '20:30',
        slotDurationMin,
        maxTokens: 25,
        isActive: true,
      },
    );
  }
  return rules;
}

function parseScheduleRulesInput(rawSchedules, defaultSlotDuration = 15) {
  if (!Array.isArray(rawSchedules) || rawSchedules.length === 0) {
    throw ApiError.badRequest('schedules must be a non-empty array');
  }

  const seenKeys = new Set();
  return rawSchedules.map((item, idx) => {
    const dayOfWeek = parseNumber(item?.dayOfWeek, `schedules[${idx}].dayOfWeek`, {
      required: true,
      min: 0,
      max: 6,
      integer: true,
    });
    const session = parseEnum(
      item?.session,
      MED_SESSION_PERIODS,
      `schedules[${idx}].session`,
      { required: false, defaultValue: 'MORNING' },
    );
    const key = `${dayOfWeek}:${session}`;
    if (seenKeys.has(key)) {
      throw ApiError.badRequest(`Duplicate schedule rule for dayOfWeek=${dayOfWeek}, session=${session}`);
    }
    seenKeys.add(key);

    const startTime = parseTimeHHmm(item?.startTime, `schedules[${idx}].startTime`);
    const endTime = parseTimeHHmm(item?.endTime, `schedules[${idx}].endTime`);
    if (parseTimeToMinutes(endTime) <= parseTimeToMinutes(startTime)) {
      throw ApiError.badRequest(`schedules[${idx}].endTime must be after startTime`);
    }

    const slotDurationMin = parseNumber(
      item?.slotDurationMin,
      `schedules[${idx}].slotDurationMin`,
      { required: false, min: 5, max: 120, integer: true, defaultValue: defaultSlotDuration },
    );
    const maxTokens = parseNumber(item?.maxTokens, `schedules[${idx}].maxTokens`, {
      required: false,
      min: 1,
      max: 250,
      integer: true,
      defaultValue: 25,
    });
    const isActive = parseBooleanFlag(item?.isActive, true);

    return {
      dayOfWeek,
      session,
      startTime,
      endTime,
      slotDurationMin,
      maxTokens,
      isActive,
    };
  });
}

async function resolveOwnedFacility(userId, explicitFacilityId = null) {
  if (explicitFacilityId) {
    const facility = await prisma.medicalFacility.findUnique({
      where: { id: explicitFacilityId },
    });
    if (!facility) {
      throw ApiError.notFound('Medical facility not found');
    }
    if (facility.ownerId !== userId) {
      throw ApiError.forbidden('You do not own this medical facility');
    }
    return facility;
  }

  const facility = await prisma.medicalFacility.findFirst({
    where: { ownerId: userId },
    orderBy: { createdAt: 'desc' },
  });
  if (!facility) {
    throw ApiError.forbidden('Register a medical facility first');
  }
  return facility;
}

function summarizeNonDoctorFacilityStatus(facility, nowParts) {
  if (nowParts.isToday && facility.isOpenOverride === false) {
    return {
      consultingStatus: 'CLOSED_TODAY',
      todayHoursLabel: 'Closed today',
      nextOpensAt: null,
    };
  }
  if (facility.is24x7) {
    return {
      consultingStatus: 'OPEN_24X7',
      todayHoursLabel: 'Open 24×7',
      nextOpensAt: null,
    };
  }
  if (nowParts.isToday && facility.isOpenOverride === true) {
    return {
      consultingStatus: 'OPEN_NOW',
      todayHoursLabel: '8:00 AM - 9:00 PM',
      nextOpensAt: null,
    };
  }
  if (nowParts.isPastDate) {
    return {
      consultingStatus: 'CLOSED_TODAY',
      todayHoursLabel: '8:00 AM - 9:00 PM',
      nextOpensAt: null,
    };
  }
  if (!nowParts.isToday) {
    return {
      consultingStatus: 'OPENS_LATER',
      todayHoursLabel: '8:00 AM - 9:00 PM',
      nextOpensAt: '8:00 AM',
    };
  }
  const now = nowParts.nowMinutesOfDay;
  if (now < 8 * 60) {
    return { consultingStatus: 'OPENS_LATER', todayHoursLabel: '8:00 AM - 9:00 PM', nextOpensAt: '8:00 AM' };
  }
  if (now < 21 * 60) {
    return {
      consultingStatus: 21 * 60 - now <= 30 ? 'CLOSING_SOON' : 'OPEN_NOW',
      todayHoursLabel: '8:00 AM - 9:00 PM',
      nextOpensAt: null,
    };
  }
  return { consultingStatus: 'CLOSED_TODAY', todayHoursLabel: '8:00 AM - 9:00 PM', nextOpensAt: null };
}

function matchesFacilitySpecialty(facility, specialty) {
  if (!specialty) return true;
  if (facility.primarySpecialty === specialty) return true;
  if (Array.isArray(facility.specialties) && facility.specialties.includes(specialty)) return true;
  return (facility.doctors || []).some((d) => d.specialty === specialty);
}

function matchesFacilitySearch(facility, q, matchedSpecialties) {
  if (!q) return true;
  const qLower = q.toLowerCase();

  const textFields = [
    facility.name,
    facility.locality,
    facility.district,
    facility.description,
    facility.address,
    facility.facilityType?.replace(/_/g, ' '),
    facility.primarySpecialty?.replace(/_/g, ' '),
  ];
  if (textFields.some((f) => String(f || '').toLowerCase().includes(qLower))) {
    return true;
  }

  if (
    (facility.doctors || []).some(
      (d) =>
        String(d.name || '').toLowerCase().includes(qLower) ||
        String(d.qualification || '').toLowerCase().includes(qLower) ||
        String(d.specialty || '').toLowerCase().replace(/_/g, ' ').includes(qLower),
    )
  ) {
    return true;
  }

  if (
    (facility.labCatalog || []).some(
      (t) =>
        String(t.testName || '').toLowerCase().includes(qLower) ||
        String(t.category || '').toLowerCase().includes(qLower),
    )
  ) {
    return true;
  }

  if (matchedSpecialties.length > 0) {
    return matchedSpecialties.some((spec) => matchesFacilitySpecialty(facility, spec));
  }

  return false;
}

// ─── DISCOVERY & FACILITIES ──────────────────────────────────────────

const getNearbyClinics = async (req, res, next) => {
  try {
    const geo = parseGeoQuery(req.query, 15);
    const transport = parseTransportMode(req.query.transport, '2W');
    const requestedDate = parseDateYYYYMMDD(req.query.date || req.query.dateStr, 'date', {
      required: false,
    });
    const specialty = parseEnum(req.query.specialty, MED_SPECIALTIES, 'specialty', {
      required: false,
    });
    const facilityType = parseEnum(req.query.facilityType, MED_FACILITY_TYPES, 'facilityType', {
      required: false,
    });
    const openNow = parseBooleanFlag(req.query.openNow, false);
    const reachableOnly = parseBooleanFlag(req.query.reachableOnly, false);
    const emergencyOnly = parseBooleanFlag(req.query.emergencyOnly, false);
    const homeCollection = parseBooleanFlag(req.query.homeCollection, false);
    const q = parseOptionalString(req.query.q, 'q', { defaultValue: '' });

    const todayParts = getLocalDateParts(DEFAULT_TIMEZONE);
    const targetDateStr = requestedDate || todayParts.dateStr;
    const isPastDate = targetDateStr < todayParts.dateStr;
    const nowParts = {
      ...getLocalDateParts(DEFAULT_TIMEZONE, targetDateStr),
      isPastDate,
    };

    const where = {};
    if (geo.hasCoords) {
      where.lat = { gte: geo.box.minLat, lte: geo.box.maxLat };
      where.lng = { gte: geo.box.minLng, lte: geo.box.maxLng };
    }
    if (facilityType) {
      where.facilityType = facilityType;
    }
    if (emergencyOnly) {
      where.OR = [{ emergencySupported: true }, { facilityType: 'EMERGENCY_CENTER' }];
    }

    const rawFacilities = await prisma.medicalFacility.findMany({
      where,
      include: {
        doctors: {
          orderBy: { consultationFee: 'asc' },
          include: {
            schedules: { orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }] },
            overrides: { where: { dateStr: targetDateStr } },
          },
        },
        labCatalog: {
          select: {
            id: true,
            testName: true,
            category: true,
            price: true,
            homeCollectionAvailable: true,
          },
        },
      },
      take: 250,
    });

    // Exact Haversine distance filter
    const withDistance = rawFacilities
      .map((facility) => {
        if (!geo.hasCoords) {
          return { facility, rawKm: null, distanceKm: null };
        }
        const rawKm = haversineDistanceKm(
          geo.centerLat,
          geo.centerLng,
          facility.lat,
          facility.lng,
        );
        return {
          facility,
          rawKm,
          distanceKm: Math.round(rawKm * 10) / 10,
        };
      })
      .filter((entry) => !geo.hasCoords || entry.rawKm <= geo.radiusKm);

    // Batch fetch active appointments for all candidate doctors & saved flags
    const doctorIds = withDistance.flatMap((e) => e.facility.doctors.map((d) => d.id));
    const facilityIds = withDistance.map((e) => e.facility.id);

    const [activeAppointments, savedRows] = await Promise.all([
      doctorIds.length > 0
        ? prisma.clinicAppointment.findMany({
            where: {
              doctorId: { in: doctorIds },
              appointmentDate: targetDateStr,
              status: { in: ACTIVE_APPOINTMENT_STATUSES },
            },
            select: {
              id: true,
              doctorId: true,
              appointmentDate: true,
              slotStartTime: true,
              tokenNumber: true,
              status: true,
            },
          })
        : [],
      req.user && facilityIds.length > 0
        ? prisma.savedMedFacility.findMany({
            where: {
              userId: req.user.id,
              facilityId: { in: facilityIds },
            },
            select: { facilityId: true },
          })
        : [],
    ]);

    const apptsByDoctor = new Map();
    for (const appt of activeAppointments) {
      if (!apptsByDoctor.has(appt.doctorId)) apptsByDoctor.set(appt.doctorId, []);
      apptsByDoctor.get(appt.doctorId).push(appt);
    }
    const savedSet = new Set(savedRows.map((s) => s.facilityId));
    const matchedSpecialties = matchSpecialtiesFromQuery(q);

    const enriched = [];

    for (const { facility, rawKm, distanceKm } of withDistance) {
      if (specialty && !matchesFacilitySpecialty(facility, specialty)) continue;
      if (
        homeCollection &&
        !facility.homeVisitSupported &&
        !facility.labCatalog.some((t) => t.homeCollectionAvailable)
      ) {
        continue;
      }
      if (!matchesFacilitySearch(facility, q, matchedSpecialties)) continue;

      const tz = facility.timezone || DEFAULT_TIMEZONE;
      const facilityTodayParts = getLocalDateParts(tz);
      const facilityNowParts = {
        ...getLocalDateParts(tz, targetDateStr),
        isPastDate: targetDateStr < facilityTodayParts.dateStr,
      };

      const eta = geo.hasCoords ? computeMultiModalEta(rawKm, tz) : null;
      const etaMinutes = eta ? etaForTransport(eta, transport) : 0;

      const doctorSummaries = facility.doctors.map((doc) => {
        const docAppts = apptsByDoctor.get(doc.id) || [];
        const slotResult = generateDoctorSlotsForDate({
          doctor: { ...doc, is24x7: facility.is24x7, facility },
          schedules: doc.schedules,
          overrides: doc.overrides,
          activeAppointments: docAppts,
          dateStr: targetDateStr,
          nowParts: facilityNowParts,
          etaMin: etaMinutes,
        });
        return {
          id: doc.id,
          name: doc.name,
          qualification: doc.qualification,
          specialty: doc.specialty,
          experienceYears: doc.experienceYears,
          consultationFee: doc.consultationFee,
          bookingMode: doc.bookingMode,
          slotDurationMin: doc.slotDurationMin,
          currentServingToken: doc.currentServingToken,
          delayMinutes: doc.delayMinutes,
          isAvailableToday: doc.isAvailableToday,
          avatarUrl: doc.avatarUrl,
          consultingStatus: slotResult.consultingStatus,
          todayHoursLabel: slotResult.todayHoursLabel,
          nextOpensAt: slotResult.nextOpensAt,
          totalFreeSlotsToday: slotResult.totalFreeSlotsToday,
          reachableSlotsCount: slotResult.reachableSlotsCount,
          nextAvailableSlot: slotResult.nextAvailableSlot,
          previewSlots: slotResult.previewSlots,
          tokenSummary: slotResult.tokenSummary,
        };
      });

      let consultingStatus = 'CLOSED_TODAY';
      let todayHoursLabel = 'Closed today';
      let nextOpensAt = null;
      let totalFreeSlotsToday = 0;
      let reachableSlotsCount = 0;
      let nextAvailableSlot = null;
      let previewSlots = [];
      let leadTokenSummary = null;

      if (facilityNowParts.isToday && facility.isOpenOverride === false) {
        consultingStatus = 'CLOSED_TODAY';
        todayHoursLabel = 'Closed today';
      } else if (doctorSummaries.length > 0) {
        const relevantDoctors = specialty
          ? doctorSummaries.filter((d) => d.specialty === specialty)
          : matchedSpecialties.length > 0
            ? doctorSummaries.filter((d) => matchedSpecialties.includes(d.specialty))
            : doctorSummaries;
        const pool = relevantDoctors.length > 0 ? relevantDoctors : doctorSummaries;

        const sortedByStatus = pool
          .slice()
          .sort(
            (a, b) =>
              (STATUS_PRIORITY[a.consultingStatus] ?? 9) -
                (STATUS_PRIORITY[b.consultingStatus] ?? 9) ||
              b.reachableSlotsCount - a.reachableSlotsCount,
          );
        const leadDoc = sortedByStatus[0];
        consultingStatus = leadDoc.consultingStatus;
        todayHoursLabel = leadDoc.todayHoursLabel;
        nextOpensAt = leadDoc.nextOpensAt;
        leadTokenSummary = leadDoc.tokenSummary || null;

        totalFreeSlotsToday = pool.reduce((sum, d) => sum + d.totalFreeSlotsToday, 0);
        reachableSlotsCount = pool.reduce((sum, d) => sum + d.reachableSlotsCount, 0);

        const nextCandidate = pool
          .map((d) => d.nextAvailableSlot)
          .filter(Boolean)
          .sort((a, b) => a.startTime.localeCompare(b.startTime))[0];
        nextAvailableSlot = nextCandidate || null;
        previewSlots = leadDoc.previewSlots;
      } else {
        const nonDocSummary = summarizeNonDoctorFacilityStatus(facility, facilityNowParts);
        consultingStatus = nonDocSummary.consultingStatus;
        todayHoursLabel = nonDocSummary.todayHoursLabel;
        nextOpensAt = nonDocSummary.nextOpensAt;
      }

      if (openNow && !OPEN_STATUS_SET.has(consultingStatus)) continue;
      if (reachableOnly) {
        if (doctorSummaries.length > 0 && reachableSlotsCount <= 0) continue;
        if (doctorSummaries.length === 0 && !OPEN_STATUS_SET.has(consultingStatus)) continue;
      }

      const fees = facility.doctors.map((d) => d.consultationFee).filter((f) => Number.isFinite(f));
      const minConsultationFee = fees.length > 0 ? Math.min(...fees) : null;

      enriched.push({
        id: facility.id,
        ownerId: facility.ownerId,
        name: facility.name,
        facilityType: facility.facilityType,
        primarySpecialty: facility.primarySpecialty,
        specialties: facility.specialties,
        description: facility.description,
        address: facility.address,
        locality: facility.locality,
        district: facility.district,
        timezone: tz,
        lat: facility.lat,
        lng: facility.lng,
        phone: facility.phone,
        whatsappPhone: facility.whatsappPhone,
        photos: facility.photos,
        amenities: facility.amenities,
        is24x7: facility.is24x7,
        emergencySupported: facility.emergencySupported,
        homeVisitSupported: facility.homeVisitSupported,
        isOpenOverride: facility.isOpenOverride,
        isVerified: facility.isVerified,
        rating: facility.rating,
        reviewCount: facility.reviewCount,
        appointmentsCount: facility.appointmentsCount,
        distanceKm,
        eta,
        etaBreakdown: eta,
        etaMinutes: geo.hasCoords ? etaMinutes : null,
        selectedEtaMin: geo.hasCoords ? etaMinutes : null,
        consultingStatus,
        isOpenNow: OPEN_STATUS_SET.has(consultingStatus),
        todayHoursLabel,
        nextOpensAt,
        totalFreeSlotsToday,
        reachableSlotsCount,
        nextAvailableSlot,
        previewSlots,
        tokenSummary: leadTokenSummary,
        startingFee: minConsultationFee,
        minConsultationFee,
        doctorCount: doctorSummaries.length,
        doctors: doctorSummaries,
        labTestsCount: facility.labCatalog.length,
        isSaved: savedSet.has(facility.id),
        _rawKm: rawKm ?? Infinity,
      });
    }

    const sortBy = String(req.query.sort || 'eta').trim().toLowerCase();
    enriched.sort((a, b) => {
      if (sortBy === 'rating') {
        return (b.rating || 0) - (a.rating || 0) || a._rawKm - b._rawKm;
      }
      if (sortBy === 'fee') {
        const aFee = a.startingFee ?? Infinity;
        const bFee = b.startingFee ?? Infinity;
        if (aFee !== bFee) return aFee - bFee;
        return a._rawKm - b._rawKm;
      }
      if (sortBy === 'distance') {
        if (a._rawKm !== b._rawKm) return a._rawKm - b._rawKm;
        return (a.etaMinutes ?? Infinity) - (b.etaMinutes ?? Infinity);
      }
      if (sortBy === 'next_slot') {
        const aSlot = a.nextAvailableSlot?.startTime || '99:99';
        const bSlot = b.nextAvailableSlot?.startTime || '99:99';
        if (aSlot !== bSlot) return aSlot.localeCompare(bSlot);
        return (a.etaMinutes ?? Infinity) - (b.etaMinutes ?? Infinity);
      }

      const aActive = OPEN_STATUS_SET.has(a.consultingStatus) || a.reachableSlotsCount > 0 ? 0 : 1;
      const bActive = OPEN_STATUS_SET.has(b.consultingStatus) || b.reachableSlotsCount > 0 ? 0 : 1;
      if (aActive !== bActive) return aActive - bActive;

      if (geo.hasCoords) {
        const aEta = a.etaMinutes ?? Infinity;
        const bEta = b.etaMinutes ?? Infinity;
        if (aEta !== bEta) return aEta - bEta;
        if (a._rawKm !== b._rawKm) return a._rawKm - b._rawKm;
      }

      const statusDiff =
        (STATUS_PRIORITY[a.consultingStatus] ?? 9) - (STATUS_PRIORITY[b.consultingStatus] ?? 9);
      if (statusDiff !== 0) return statusDiff;

      return (b.rating || 0) - (a.rating || 0);
    });

    const clinics = enriched.map(({ _rawKm, ...rest }) => rest);

    return ApiResponse.success(res, {
      clinics,
      matchedSpecialties,
      serverNowIso: new Date().toISOString(),
      date: targetDateStr,
      transport,
    });
  } catch (err) {
    next(err);
  }
};

const getRouteEta = async (req, res, next) => {
  try {
    const fromCoords = parseCoords(
      req.query.fromLat ?? req.query.lat,
      req.query.fromLng ?? req.query.lng,
      { required: true },
    );
    const transport = parseTransportMode(req.query.transport, '2W');

    let toLat;
    let toLng;
    let timezone = DEFAULT_TIMEZONE;

    const resolvedFacilityId = req.params.id || req.query.facilityId;
    if (resolvedFacilityId) {
      const facility = await prisma.medicalFacility.findUnique({
        where: { id: String(resolvedFacilityId) },
        select: { lat: true, lng: true, timezone: true },
      });
      if (!facility) {
        throw ApiError.notFound('Medical facility not found');
      }
      toLat = facility.lat;
      toLng = facility.lng;
      timezone = facility.timezone || DEFAULT_TIMEZONE;
    } else {
      const toCoords = parseCoords(req.query.toLat, req.query.toLng, { required: true });
      toLat = toCoords.lat;
      toLng = toCoords.lng;
    }

    const result = await fetchRoadRouteEta({
      fromLat: fromCoords.lat,
      fromLng: fromCoords.lng,
      toLat,
      toLng,
      transport,
      timezone,
    });

    return ApiResponse.success(res, result);
  } catch (err) {
    next(err);
  }
};

const getClinicDetail = async (req, res, next) => {
  try {
    const { id } = req.params;
    const coords = parseCoords(req.query.lat, req.query.lng, { required: false });
    const transport = parseTransportMode(req.query.transport, '2W');
    const requestedDate = parseDateYYYYMMDD(req.query.date || req.query.dateStr, 'date', {
      required: false,
    });

    const facility = await prisma.medicalFacility.findUnique({
      where: { id },
      include: {
        owner: { select: SAFE_USER_SELECT },
        doctors: {
          orderBy: { consultationFee: 'asc' },
          include: {
            schedules: { orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }] },
            overrides: { orderBy: { dateStr: 'asc' } },
          },
        },
        labCatalog: { orderBy: [{ category: 'asc' }, { testName: 'asc' }] },
        reviews: {
          orderBy: { createdAt: 'desc' },
          take: 25,
          include: { user: { select: SAFE_USER_SELECT } },
        },
      },
    });

    if (!facility) {
      throw ApiError.notFound('Medical facility not found');
    }

    const tz = facility.timezone || DEFAULT_TIMEZONE;
    const todayParts = getLocalDateParts(tz);
    const targetDateStr = requestedDate || todayParts.dateStr;
    const nowParts = {
      ...getLocalDateParts(tz, targetDateStr),
      isPastDate: targetDateStr < todayParts.dateStr,
    };

    const rawKm = coords
      ? haversineDistanceKm(coords.lat, coords.lng, facility.lat, facility.lng)
      : null;
    const distanceKm = rawKm !== null ? Math.round(rawKm * 10) / 10 : null;
    const eta = rawKm !== null ? computeMultiModalEta(rawKm, tz) : null;
    const etaMinutes = eta ? etaForTransport(eta, transport) : 0;

    const doctorIds = facility.doctors.map((d) => d.id);
    const [activeAppointments, savedRecord] = await Promise.all([
      doctorIds.length > 0
        ? prisma.clinicAppointment.findMany({
            where: {
              doctorId: { in: doctorIds },
              appointmentDate: targetDateStr,
              status: { in: ACTIVE_APPOINTMENT_STATUSES },
            },
            select: {
              id: true,
              doctorId: true,
              appointmentDate: true,
              slotStartTime: true,
              tokenNumber: true,
              status: true,
            },
          })
        : [],
      req.user
        ? prisma.savedMedFacility.findUnique({
            where: { userId_facilityId: { userId: req.user.id, facilityId: facility.id } },
          })
        : null,
    ]);

    const apptsByDoctor = new Map();
    for (const appt of activeAppointments) {
      if (!apptsByDoctor.has(appt.doctorId)) apptsByDoctor.set(appt.doctorId, []);
      apptsByDoctor.get(appt.doctorId).push(appt);
    }

    const doctors = facility.doctors.map((doc) => {
      const slotSummary = generateDoctorSlotsForDate({
        doctor: { ...doc, is24x7: facility.is24x7, facility },
        schedules: doc.schedules,
        overrides: doc.overrides,
        activeAppointments: apptsByDoctor.get(doc.id) || [],
        dateStr: targetDateStr,
        nowParts,
        etaMin: etaMinutes,
      });

      return {
        ...doc,
        ...slotSummary,
      };
    });

    let facilityStatus = summarizeNonDoctorFacilityStatus(facility, nowParts);
    if (doctors.length > 0) {
      const lead = doctors
        .slice()
        .sort(
          (a, b) =>
            (STATUS_PRIORITY[a.consultingStatus] ?? 9) -
            (STATUS_PRIORITY[b.consultingStatus] ?? 9),
        )[0];
      facilityStatus = {
        consultingStatus:
          nowParts.isToday && facility.isOpenOverride === false
            ? 'CLOSED_TODAY'
            : lead.consultingStatus,
        todayHoursLabel:
          nowParts.isToday && facility.isOpenOverride === false
            ? 'Closed today'
            : lead.todayHoursLabel,
        nextOpensAt: lead.nextOpensAt,
      };
    }

    const clinicFees = doctors.map((d) => d.consultationFee).filter((f) => Number.isFinite(f));
    const minClinicFee = clinicFees.length > 0 ? Math.min(...clinicFees) : null;

    return ApiResponse.success(res, {
      ...facility,
      ...facilityStatus,
      isOpenNow: OPEN_STATUS_SET.has(facilityStatus.consultingStatus),
      doctors,
      startingFee: minClinicFee,
      minConsultationFee: minClinicFee,
      distanceKm,
      eta,
      etaBreakdown: eta,
      etaMinutes: coords ? etaMinutes : null,
      selectedEtaMin: coords ? etaMinutes : null,
      isSaved: Boolean(savedRecord),
      date: targetDateStr,
      dateStr: targetDateStr,
      transport,
      serverNowIso: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
};

const getDoctorSlots = async (req, res, next) => {
  try {
    const { doctorId } = req.params;
    const coords = parseCoords(req.query.lat, req.query.lng, { required: false });
    const transport = parseTransportMode(req.query.transport, '2W');
    const requestedDate = parseDateYYYYMMDD(req.query.date || req.query.dateStr, 'date', {
      required: false,
    });
    const explicitEta = parseNumber(req.query.etaMin, 'etaMin', {
      required: false,
      min: 0,
      max: 600,
    });

    const doctor = await prisma.medicalDoctor.findUnique({
      where: { id: doctorId },
      include: {
        facility: true,
        schedules: { orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }] },
        overrides: true,
      },
    });

    if (!doctor) {
      throw ApiError.notFound('Doctor not found');
    }

    const tz = doctor.facility?.timezone || DEFAULT_TIMEZONE;
    const todayParts = getLocalDateParts(tz);
    const targetDateStr = requestedDate || todayParts.dateStr;
    const nowParts = {
      ...getLocalDateParts(tz, targetDateStr),
      isPastDate: targetDateStr < todayParts.dateStr,
    };

    let eta = null;
    let etaMin = 0;
    if (coords && doctor.facility) {
      const rawKm = haversineDistanceKm(
        coords.lat,
        coords.lng,
        doctor.facility.lat,
        doctor.facility.lng,
      );
      eta = computeMultiModalEta(rawKm, tz);
      etaMin = etaForTransport(eta, transport);
    }
    if (explicitEta !== undefined) {
      etaMin = explicitEta;
    }

    const [activeAppointments, maxTokenAgg] = await Promise.all([
      prisma.clinicAppointment.findMany({
        where: {
          doctorId,
          appointmentDate: targetDateStr,
          status: { in: ACTIVE_APPOINTMENT_STATUSES },
        },
        select: {
          id: true,
          appointmentDate: true,
          slotStartTime: true,
          tokenNumber: true,
          status: true,
        },
      }),
      prisma.clinicAppointment.aggregate({
        where: { doctorId, appointmentDate: targetDateStr },
        _max: { tokenNumber: true },
      }),
    ]);

    const slotResult = generateDoctorSlotsForDate({
      doctor: { ...doctor, is24x7: doctor.facility?.is24x7 },
      schedules: doctor.schedules,
      overrides: doctor.overrides,
      activeAppointments,
      dateStr: targetDateStr,
      nowParts,
      etaMin,
    });

    if (slotResult.tokenSummary && maxTokenAgg._max.tokenNumber) {
      const highest = Math.max(
        slotResult.tokenSummary.currentServingToken,
        maxTokenAgg._max.tokenNumber,
      );
      slotResult.tokenSummary.nextTokenNumber = highest + 1;
      slotResult.tokenSummary.tokensRemaining = Math.max(
        0,
        slotResult.tokenSummary.maxTokens - highest,
      );
    }

    return ApiResponse.success(res, {
      doctor: {
        id: doctor.id,
        facilityId: doctor.facilityId,
        name: doctor.name,
        qualification: doctor.qualification,
        specialty: doctor.specialty,
        experienceYears: doctor.experienceYears,
        consultationFee: doctor.consultationFee,
        followUpFee: doctor.followUpFee,
        followUpValidDays: doctor.followUpValidDays,
        languages: doctor.languages,
        bookingMode: doctor.bookingMode,
        slotDurationMin: doctor.slotDurationMin,
        currentServingToken: doctor.currentServingToken,
        delayMinutes: doctor.delayMinutes,
        isAvailableToday: doctor.isAvailableToday,
        avatarUrl: doctor.avatarUrl,
      },
      facility: {
        id: doctor.facility.id,
        name: doctor.facility.name,
        locality: doctor.facility.locality,
        timezone: tz,
        lat: doctor.facility.lat,
        lng: doctor.facility.lng,
      },
      eta,
      etaMin,
      transport,
      date: targetDateStr,
      dateStr: targetDateStr,
      ...slotResult,
    });
  } catch (err) {
    next(err);
  }
};

const toggleSaveClinic = async (req, res, next) => {
  try {
    const { id } = req.params;
    const facility = await prisma.medicalFacility.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!facility) {
      throw ApiError.notFound('Medical facility not found');
    }

    const existing = await prisma.savedMedFacility.findUnique({
      where: {
        userId_facilityId: {
          userId: req.user.id,
          facilityId: id,
        },
      },
    });

    if (existing) {
      await prisma.savedMedFacility.delete({ where: { id: existing.id } });
      return ApiResponse.success(res, { saved: false, facilityId: id }, 'Removed from saved clinics');
    }

    await prisma.savedMedFacility.create({
      data: {
        userId: req.user.id,
        facilityId: id,
      },
    });

    return ApiResponse.success(res, { saved: true, facilityId: id }, 'Clinic saved');
  } catch (err) {
    next(err);
  }
};

const getSavedClinics = async (req, res, next) => {
  try {
    const savedRows = await prisma.savedMedFacility.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      include: {
        facility: {
          include: {
            doctors: {
              orderBy: { consultationFee: 'asc' },
              include: {
                schedules: { orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }] },
                overrides: true,
              },
            },
            labCatalog: true,
          },
        },
      },
    });

    const todayStr = getLocalDateParts(DEFAULT_TIMEZONE).dateStr;
    const clinics = savedRows.map((row) => {
      const f = row.facility;
      const tz = f.timezone || DEFAULT_TIMEZONE;
      const nowParts = { ...getLocalDateParts(tz, todayStr), isPastDate: false };
      const fees = f.doctors.map((d) => d.consultationFee).filter((v) => Number.isFinite(v));
      const nonDoc = summarizeNonDoctorFacilityStatus(f, nowParts);
      return {
        ...f,
        isSaved: true,
        startingFee: fees.length > 0 ? Math.min(...fees) : null,
        consultingStatus: f.doctors.length > 0 ? 'OPEN_NOW' : nonDoc.consultingStatus,
        isOpenNow: f.isOpenOverride !== false && (f.doctors.length > 0 || OPEN_STATUS_SET.has(nonDoc.consultingStatus)),
        todayHoursLabel: nonDoc.todayHoursLabel,
      };
    });

    return ApiResponse.success(res, { clinics });
  } catch (err) {
    next(err);
  }
};

// ─── FACILITY & DOCTOR ONBOARDING / MANAGEMENT ───────────────────────

const registerFacility = async (req, res, next) => {
  try {
    const name = parseRequiredString(req.body.name, 'name', { maxLength: 160 });
    const facilityType = parseEnum(
      req.body.facilityType,
      MED_FACILITY_TYPES,
      'facilityType',
      { required: false, defaultValue: 'CLINIC' },
    );
    const primarySpecialty = parseEnum(
      req.body.primarySpecialty,
      MED_SPECIALTIES,
      'primarySpecialty',
      { required: false, defaultValue: 'GENERAL_PHYSICIAN' },
    );
    const coords = parseCoords(req.body.lat, req.body.lng, { required: true });

    const rawSpecialties = Array.isArray(req.body.specialties)
      ? req.body.specialties.map((s, idx) =>
          parseEnum(s, MED_SPECIALTIES, `specialties[${idx}]`),
        )
      : [primarySpecialty];
    if (!rawSpecialties.includes(primarySpecialty)) {
      rawSpecialties.unshift(primarySpecialty);
    }

    const registrationNo = parseOptionalString(req.body.registrationNo, 'registrationNo', {
      defaultValue: null,
      allowNull: true,
    });
    const description = parseOptionalString(req.body.description, 'description', {
      defaultValue: '',
    });
    const address = parseOptionalString(req.body.address, 'address', { defaultValue: '' });
    const locality = parseOptionalString(req.body.locality, 'locality', { defaultValue: '' });
    const district = parseOptionalString(req.body.district, 'district', { defaultValue: '' });
    const timezone = parseOptionalString(req.body.timezone, 'timezone', {
      defaultValue: DEFAULT_TIMEZONE,
    });
    const phone = parseOptionalString(req.body.phone, 'phone', {
      defaultValue: req.user.phone || null,
      allowNull: true,
    });
    const whatsappPhone = parseOptionalString(req.body.whatsappPhone, 'whatsappPhone', {
      defaultValue: null,
      allowNull: true,
    });
    const photos = parseStringArray(req.body.photos, 'photos', { defaultValue: [] });
    const amenities = parseStringArray(req.body.amenities, 'amenities', { defaultValue: [] });
    const is24x7 = parseBooleanFlag(req.body.is24x7, false);
    const emergencySupported = parseBooleanFlag(req.body.emergencySupported, false);
    const homeVisitSupported = parseBooleanFlag(req.body.homeVisitSupported, false);

    // Initial doctor details (supports nested `doctor` object or flat fields)
    const docInput = req.body.doctor && typeof req.body.doctor === 'object' ? req.body.doctor : {};
    const doctorName =
      parseOptionalString(
        docInput.name ?? req.body.doctorName,
        'doctor.name',
        { defaultValue: req.user.displayName || `Dr. ${name}` },
      ) || `Dr. ${name}`;
    const doctorSpecialty = parseEnum(
      docInput.specialty ?? req.body.doctorSpecialty,
      MED_SPECIALTIES,
      'doctor.specialty',
      { required: false, defaultValue: primarySpecialty },
    );
    const qualification = parseOptionalString(
      docInput.qualification ?? req.body.qualification,
      'doctor.qualification',
      { defaultValue: 'MBBS' },
    );
    const councilRegNo = parseOptionalString(
      docInput.councilRegNo ?? req.body.councilRegNo,
      'doctor.councilRegNo',
      { defaultValue: null, allowNull: true },
    );
    const experienceYears = parseNumber(
      docInput.experienceYears ?? req.body.experienceYears,
      'doctor.experienceYears',
      { required: false, min: 0, max: 70, integer: true, defaultValue: 3 },
    );
    const consultationFee = parseNumber(
      docInput.consultationFee ?? req.body.consultationFee,
      'doctor.consultationFee',
      { required: false, min: 0, max: 50000, defaultValue: 300 },
    );
    const followUpFee = parseNumber(
      docInput.followUpFee ?? req.body.followUpFee,
      'doctor.followUpFee',
      { required: false, min: 0, max: 50000, defaultValue: undefined },
    );
    const bookingMode = parseEnum(
      docInput.bookingMode ?? req.body.bookingMode,
      MED_BOOKING_MODES,
      'doctor.bookingMode',
      { required: false, defaultValue: 'TIME_SLOT' },
    );
    const slotDurationMin = parseNumber(
      docInput.slotDurationMin ?? req.body.slotDurationMin,
      'doctor.slotDurationMin',
      { required: false, min: 5, max: 120, integer: true, defaultValue: 15 },
    );
    const languages = parseStringArray(
      docInput.languages ?? req.body.languages,
      'doctor.languages',
      { defaultValue: ['Malayalam', 'English'] },
    );

    const rawSchedules = req.body.schedules || docInput.schedules;
    const scheduleRows = rawSchedules
      ? parseScheduleRulesInput(rawSchedules, slotDurationMin)
      : defaultSchedulesForFacility(is24x7, slotDurationMin);

    const created = await prisma.$transaction(async (tx) => {
      const facility = await tx.medicalFacility.create({
        data: {
          ownerId: req.user.id,
          name,
          facilityType,
          primarySpecialty,
          specialties: rawSpecialties,
          registrationNo,
          description,
          address,
          locality,
          district,
          timezone,
          lat: coords.lat,
          lng: coords.lng,
          phone,
          whatsappPhone,
          photos,
          amenities,
          is24x7,
          emergencySupported,
          homeVisitSupported,
        },
      });

      const doctor = await tx.medicalDoctor.create({
        data: {
          facilityId: facility.id,
          userId: req.user.id,
          name: doctorName,
          qualification,
          specialty: doctorSpecialty,
          councilRegNo,
          experienceYears,
          consultationFee,
          followUpFee: followUpFee ?? null,
          languages,
          bookingMode,
          slotDurationMin,
          schedules: {
            create: scheduleRows,
          },
        },
        include: {
          schedules: { orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }] },
        },
      });

      return { ...facility, doctors: [doctor] };
    }, { maxWait: 10000, timeout: 25000 });

    return ApiResponse.created(res, created, 'Medical facility registered successfully');
  } catch (err) {
    next(err);
  }
};

const getMyFacility = async (req, res, next) => {
  try {
    const facility = await prisma.medicalFacility.findFirst({
      where: { ownerId: req.user.id },
      orderBy: { createdAt: 'desc' },
      include: {
        doctors: {
          orderBy: { createdAt: 'asc' },
          include: {
            schedules: { orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }] },
            overrides: { orderBy: { dateStr: 'asc' } },
          },
        },
        labCatalog: { orderBy: [{ category: 'asc' }, { testName: 'asc' }] },
      },
    });

    return ApiResponse.success(res, facility);
  } catch (err) {
    next(err);
  }
};

const updateMyFacility = async (req, res, next) => {
  try {
    const facility = await resolveOwnedFacility(req.user.id, req.body.facilityId);
    const data = {};

    if (req.body.name !== undefined) {
      data.name = parseRequiredString(req.body.name, 'name', { maxLength: 160 });
    }
    if (req.body.facilityType !== undefined) {
      data.facilityType = parseEnum(req.body.facilityType, MED_FACILITY_TYPES, 'facilityType');
    }
    if (req.body.primarySpecialty !== undefined) {
      data.primarySpecialty = parseEnum(
        req.body.primarySpecialty,
        MED_SPECIALTIES,
        'primarySpecialty',
      );
    }
    if (req.body.specialties !== undefined) {
      if (!Array.isArray(req.body.specialties)) {
        throw ApiError.badRequest('specialties must be an array');
      }
      data.specialties = req.body.specialties.map((s, i) =>
        parseEnum(s, MED_SPECIALTIES, `specialties[${i}]`),
      );
    }
    if (req.body.lat !== undefined || req.body.lng !== undefined) {
      const coords = parseCoords(
        req.body.lat ?? facility.lat,
        req.body.lng ?? facility.lng,
        { required: true },
      );
      data.lat = coords.lat;
      data.lng = coords.lng;
    }
    if (req.body.registrationNo !== undefined) {
      data.registrationNo = parseOptionalString(req.body.registrationNo, 'registrationNo', {
        allowNull: true,
      });
    }
    if (req.body.description !== undefined) {
      data.description = parseOptionalString(req.body.description, 'description', {
        defaultValue: '',
      });
    }
    if (req.body.address !== undefined) {
      data.address = parseOptionalString(req.body.address, 'address', { defaultValue: '' });
    }
    if (req.body.locality !== undefined) {
      data.locality = parseOptionalString(req.body.locality, 'locality', { defaultValue: '' });
    }
    if (req.body.district !== undefined) {
      data.district = parseOptionalString(req.body.district, 'district', { defaultValue: '' });
    }
    if (req.body.timezone !== undefined) {
      data.timezone = parseRequiredString(req.body.timezone, 'timezone', { maxLength: 80 });
    }
    if (req.body.phone !== undefined) {
      data.phone = parseOptionalString(req.body.phone, 'phone', { allowNull: true });
    }
    if (req.body.whatsappPhone !== undefined) {
      data.whatsappPhone = parseOptionalString(req.body.whatsappPhone, 'whatsappPhone', {
        allowNull: true,
      });
    }
    if (req.body.photos !== undefined) {
      data.photos = parseStringArray(req.body.photos, 'photos');
    }
    if (req.body.amenities !== undefined) {
      data.amenities = parseStringArray(req.body.amenities, 'amenities');
    }
    if (req.body.is24x7 !== undefined) {
      data.is24x7 = parseBooleanFlag(req.body.is24x7);
    }
    if (req.body.emergencySupported !== undefined) {
      data.emergencySupported = parseBooleanFlag(req.body.emergencySupported);
    }
    if (req.body.homeVisitSupported !== undefined) {
      data.homeVisitSupported = parseBooleanFlag(req.body.homeVisitSupported);
    }
    if (req.body.isOpenOverride !== undefined) {
      data.isOpenOverride =
        req.body.isOpenOverride === null ? null : parseBooleanFlag(req.body.isOpenOverride);
    }

    const updated = await prisma.medicalFacility.update({
      where: { id: facility.id },
      data,
      include: {
        doctors: {
          include: {
            schedules: { orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }] },
          },
        },
      },
    });

    emitMedEvent(req, `facility:${facility.id}`, 'med_facility_updated', {
      facilityId: facility.id,
      isOpenOverride: updated.isOpenOverride,
      is24x7: updated.is24x7,
    });

    return ApiResponse.success(res, updated, 'Facility updated successfully');
  } catch (err) {
    next(err);
  }
};

const addDoctor = async (req, res, next) => {
  try {
    const facility = await resolveOwnedFacility(req.user.id, req.body.facilityId);
    const name = parseRequiredString(req.body.name, 'name', { maxLength: 140 });
    const specialty = parseEnum(req.body.specialty, MED_SPECIALTIES, 'specialty', {
      required: false,
      defaultValue: facility.primarySpecialty,
    });
    const qualification = parseOptionalString(req.body.qualification, 'qualification', {
      defaultValue: 'MBBS',
    });
    const councilRegNo = parseOptionalString(req.body.councilRegNo, 'councilRegNo', {
      defaultValue: null,
      allowNull: true,
    });
    const experienceYears = parseNumber(req.body.experienceYears, 'experienceYears', {
      required: false,
      min: 0,
      max: 70,
      integer: true,
      defaultValue: 1,
    });
    const consultationFee = parseNumber(req.body.consultationFee, 'consultationFee', {
      required: false,
      min: 0,
      max: 50000,
      defaultValue: 300,
    });
    const followUpFee = parseNumber(req.body.followUpFee, 'followUpFee', {
      required: false,
      min: 0,
      max: 50000,
      defaultValue: undefined,
    });
    const followUpValidDays = parseNumber(req.body.followUpValidDays, 'followUpValidDays', {
      required: false,
      min: 1,
      max: 90,
      integer: true,
      defaultValue: 7,
    });
    const bookingMode = parseEnum(req.body.bookingMode, MED_BOOKING_MODES, 'bookingMode', {
      required: false,
      defaultValue: 'TIME_SLOT',
    });
    const slotDurationMin = parseNumber(req.body.slotDurationMin, 'slotDurationMin', {
      required: false,
      min: 5,
      max: 120,
      integer: true,
      defaultValue: 15,
    });
    const languages = parseStringArray(req.body.languages, 'languages', {
      defaultValue: ['Malayalam', 'English'],
    });
    const avatarUrl = parseOptionalString(req.body.avatarUrl, 'avatarUrl', {
      defaultValue: null,
      allowNull: true,
    });

    const scheduleRows = req.body.schedules
      ? parseScheduleRulesInput(req.body.schedules, slotDurationMin)
      : defaultSchedulesForFacility(facility.is24x7, slotDurationMin);

    const doctor = await prisma.medicalDoctor.create({
      data: {
        facilityId: facility.id,
        name,
        qualification,
        specialty,
        councilRegNo,
        experienceYears,
        consultationFee,
        followUpFee: followUpFee ?? null,
        followUpValidDays,
        languages,
        bookingMode,
        slotDurationMin,
        avatarUrl,
        schedules: {
          create: scheduleRows,
        },
      },
      include: {
        schedules: { orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }] },
      },
    });

    return ApiResponse.created(res, doctor, 'Doctor added successfully');
  } catch (err) {
    next(err);
  }
};

const updateDoctorSchedules = async (req, res, next) => {
  try {
    const { id } = req.params;
    const doctor = await prisma.medicalDoctor.findUnique({
      where: { id },
      include: { facility: true },
    });
    if (!doctor) {
      throw ApiError.notFound('Doctor not found');
    }
    if (doctor.facility.ownerId !== req.user.id) {
      throw ApiError.forbidden('You do not own this doctor profile');
    }

    const scheduleRows = parseScheduleRulesInput(
      req.body.schedules || req.body.rules,
      doctor.slotDurationMin,
    );

    const updated = await prisma.$transaction(async (tx) => {
      await tx.doctorScheduleRule.deleteMany({ where: { doctorId: doctor.id } });
      await tx.doctorScheduleRule.createMany({
        data: scheduleRows.map((row) => ({ ...row, doctorId: doctor.id })),
      });
      return tx.medicalDoctor.findUnique({
        where: { id: doctor.id },
        include: {
          schedules: { orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }] },
        },
      });
    }, { maxWait: 10000, timeout: 25000 });

    emitMedEvent(req, `facility:${doctor.facilityId}`, 'med_schedule_updated', {
      facilityId: doctor.facilityId,
      doctorId: doctor.id,
    });

    return ApiResponse.success(res, updated, 'Doctor schedules updated successfully');
  } catch (err) {
    next(err);
  }
};

const upsertDoctorOverride = async (req, res, next) => {
  try {
    const { id } = req.params;
    const doctor = await prisma.medicalDoctor.findUnique({
      where: { id },
      include: { facility: true },
    });
    if (!doctor) {
      throw ApiError.notFound('Doctor not found');
    }
    if (doctor.facility.ownerId !== req.user.id) {
      throw ApiError.forbidden('You do not own this doctor profile');
    }

    const dateStr = parseDateYYYYMMDD(req.body.dateStr || req.body.date, 'dateStr', {
      required: true,
    });
    const isClosed = parseBooleanFlag(req.body.isClosed, false);
    const reason = parseOptionalString(req.body.reason, 'reason', { defaultValue: '' });

    let customStartTime = null;
    let customEndTime = null;
    if (!isClosed && (req.body.customStartTime || req.body.customEndTime)) {
      customStartTime = parseTimeHHmm(req.body.customStartTime, 'customStartTime', {
        required: true,
      });
      customEndTime = parseTimeHHmm(req.body.customEndTime, 'customEndTime', {
        required: true,
      });
      if (parseTimeToMinutes(customEndTime) <= parseTimeToMinutes(customStartTime)) {
        throw ApiError.badRequest('customEndTime must be after customStartTime');
      }
    }

    const override = await prisma.doctorScheduleOverride.upsert({
      where: {
        doctorId_dateStr: {
          doctorId: doctor.id,
          dateStr,
        },
      },
      create: {
        doctorId: doctor.id,
        dateStr,
        isClosed,
        customStartTime,
        customEndTime,
        reason,
      },
      update: {
        isClosed,
        customStartTime,
        customEndTime,
        reason,
      },
    });

    emitMedEvent(req, `facility:${doctor.facilityId}`, 'med_schedule_updated', {
      facilityId: doctor.facilityId,
      doctorId: doctor.id,
      dateStr,
      isClosed,
    });

    return ApiResponse.success(res, override, 'Doctor schedule override saved');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getNearbyClinics,
  getRouteEta,
  getClinicDetail,
  getDoctorSlots,
  toggleSaveClinic,
  getSavedClinics,
  registerFacility,
  getMyFacility,
  updateMyFacility,
  addDoctor,
  updateDoctorSchedules,
  upsertDoctorOverride,
  resolveOwnedFacility,
};
