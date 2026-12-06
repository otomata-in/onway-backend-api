const prisma = require('../../config/prisma');
const ApiResponse = require('../../utils/ApiResponse');
const ApiError = require('../../utils/ApiError');
const { notify, notifyMany } = require('../notifications/notifications.service');
const {
  MED_BOOKING_MODES,
  MED_SESSION_PERIODS,
  MED_APPOINTMENT_STATUSES,
  ACTIVE_APPOINTMENT_STATUSES,
  SAFE_USER_SELECT,
  parseNumber,
  parseRequiredString,
  parseOptionalString,
  parseEnum,
  parseTimeHHmm,
  parseDateYYYYMMDD,
  parseJsonArray,
  parseOptionalDate,
  generateBookingCode,
  emitMedEvent,
} = require('./med.validation');
const {
  DEFAULT_TIMEZONE,
  formatMinutesToHHmm,
  inferSessionPeriod,
  getLocalDateParts,
  generateDoctorSlotsForDate,
} = require('./med.slotEngine');
const { resolveOwnedFacility } = require('./med.controller');

const RELEASE_KEY_STATUSES = new Set(['CANCELLED', 'NO_SHOW', 'RESCHEDULED']);
const TX_OPTS = { maxWait: 10000, timeout: 25000 };

function isP2002OnFields(err, fields) {
  if (err?.code !== 'P2002') return false;
  const targets = Array.isArray(err.meta?.target)
    ? err.meta.target
    : [String(err.meta?.target || '')];
  return fields.some((f) => targets.some((t) => String(t).includes(f)));
}

async function notifyWaitlistForOpenedSlot({ doctorId, appointmentDate, session, excludeUserId }) {
  const waitlistEntries = await prisma.appointmentWaitlist.findMany({
    where: {
      doctorId,
      appointmentDate,
      isNotified: false,
      ...(session ? { OR: [{ preferredSession: null }, { preferredSession: session }] } : {}),
    },
    include: {
      doctor: { select: { name: true, facilityId: true, facility: { select: { name: true } } } },
    },
  });

  const eligible = waitlistEntries.filter((w) => w.userId !== excludeUserId);
  if (eligible.length === 0) return;

  await notifyMany(
    eligible.map((entry) => ({
      userId: entry.userId,
      type: 'MED_SLOT_OPENED',
      title: 'Consultation Slot Opened',
      body: `A slot just opened with ${entry.doctor.name} at ${entry.doctor.facility.name} on ${appointmentDate}. Book now!`,
      actionUrl: `/med/doctors/${doctorId}/slots?date=${appointmentDate}`,
    })),
  );

  await prisma.appointmentWaitlist.updateMany({
    where: { id: { in: eligible.map((e) => e.id) } },
    data: { isNotified: true },
  });
}

async function reserveSlotOrTokenInTx(tx, {
  doctor,
  appointmentDate,
  requestedBookingMode,
  requestedSlotStart,
  requestedSession,
  excludeAppointmentId = null,
}) {
  const tz = doctor.facility?.timezone || DEFAULT_TIMEZONE;
  const todayParts = getLocalDateParts(tz);
  if (appointmentDate < todayParts.dateStr) {
    throw ApiError.badRequest('Cannot book an appointment in the past');
  }

  const nowParts = {
    ...getLocalDateParts(tz, appointmentDate),
    isPastDate: false,
  };

  const existingActive = await tx.clinicAppointment.findMany({
    where: {
      doctorId: doctor.id,
      appointmentDate,
      status: { in: ACTIVE_APPOINTMENT_STATUSES },
      ...(excludeAppointmentId ? { id: { not: excludeAppointmentId } } : {}),
    },
    select: {
      id: true,
      appointmentDate: true,
      slotStartTime: true,
      tokenNumber: true,
      status: true,
    },
  });

  const slotPlan = generateDoctorSlotsForDate({
    doctor: { ...doctor, is24x7: doctor.facility?.is24x7 },
    schedules: doctor.schedules,
    overrides: doctor.overrides,
    activeAppointments: existingActive,
    dateStr: appointmentDate,
    nowParts,
    etaMin: 0,
  });

  if (slotPlan.isClosed) {
    throw ApiError.badRequest(slotPlan.closedReason || 'Doctor is unavailable on this date');
  }

  let effectiveMode = doctor.bookingMode;
  if (doctor.bookingMode === 'BOTH') {
    effectiveMode = requestedBookingMode === 'TOKEN_QUEUE' ? 'TOKEN_QUEUE' : 'TIME_SLOT';
  }

  if (effectiveMode === 'TIME_SLOT') {
    const slotStartTime = parseTimeHHmm(requestedSlotStart, 'slotStartTime', { required: true });
    const matchedSlot = slotPlan.slots.find((s) => s.startTime === slotStartTime);
    if (!matchedSlot) {
      throw ApiError.badRequest(
        `Invalid slotStartTime (${slotStartTime}) for ${appointmentDate}`,
      );
    }
    if (matchedSlot.isPast) {
      throw ApiError.badRequest('Selected time slot has already passed');
    }
    if (matchedSlot.isBooked) {
      throw ApiError.conflict('Slot already booked — pick another time');
    }

    return {
      bookingMode: 'TIME_SLOT',
      slotStartTime: matchedSlot.startTime,
      slotEndTime: matchedSlot.endTime,
      session: matchedSlot.session,
      tokenNumber: null,
      activeSlotKey: `${doctor.id}:${appointmentDate}:${matchedSlot.startTime}`,
      activeTokenKey: null,
    };
  }

  // TOKEN_QUEUE mode
  const maxTokenAgg = await tx.clinicAppointment.aggregate({
    where: { doctorId: doctor.id, appointmentDate },
    _max: { tokenNumber: true },
  });
  const currentMaxToken = Math.max(
    nowParts.isToday ? doctor.currentServingToken || 0 : 0,
    maxTokenAgg._max.tokenNumber || 0,
  );
  const tokenNumber = currentMaxToken + 1;

  if (slotPlan.tokenSummary && existingActive.length >= slotPlan.tokenSummary.maxTokens) {
    throw ApiError.conflict('Token queue for this date is full');
  }

  const fallbackSlot =
    slotPlan.slots.find((s) => !s.isPast) || slotPlan.slots[0] || {
      startTime: formatMinutesToHHmm(nowParts.nowMinutesOfDay),
      endTime: formatMinutesToHHmm(nowParts.nowMinutesOfDay + (doctor.slotDurationMin || 15)),
      session: inferSessionPeriod(nowParts.nowMinutesOfDay),
    };

  return {
    bookingMode: 'TOKEN_QUEUE',
    slotStartTime: requestedSlotStart
      ? parseTimeHHmm(requestedSlotStart, 'slotStartTime')
      : fallbackSlot.startTime,
    slotEndTime: fallbackSlot.endTime,
    session: requestedSession || fallbackSlot.session,
    tokenNumber,
    activeSlotKey: null,
    activeTokenKey: `${doctor.id}:${appointmentDate}:${tokenNumber}`,
  };
}

// ─── PATIENT APPOINTMENTS ────────────────────────────────────────────

const createAppointment = async (req, res, next) => {
  try {
    const doctorId = parseRequiredString(req.body.doctorId, 'doctorId', { maxLength: 100 });
    const appointmentDate = parseDateYYYYMMDD(req.body.appointmentDate, 'appointmentDate', {
      required: true,
    });
    const requestedBookingMode = parseEnum(
      req.body.bookingMode,
      MED_BOOKING_MODES,
      'bookingMode',
      { required: false },
    );
    const requestedSession = parseEnum(req.body.session, MED_SESSION_PERIODS, 'session', {
      required: false,
    });
    const symptomsNote = parseOptionalString(req.body.symptomsNote, 'symptomsNote', {
      defaultValue: '',
      maxLength: 1000,
    });
    const estimatedReachMin = parseNumber(req.body.estimatedReachMin, 'estimatedReachMin', {
      required: false,
      min: 0,
      max: 600,
      integer: true,
      defaultValue: null,
    });

    let patientMember = null;
    if (req.body.patientMemberId) {
      patientMember = await prisma.patientMember.findUnique({
        where: { id: String(req.body.patientMemberId) },
      });
      if (!patientMember) {
        throw ApiError.notFound('Family member profile not found');
      }
      if (patientMember.userId !== req.user.id) {
        throw ApiError.forbidden('You cannot book using another user’s family member profile');
      }
    }

    const patientName = parseRequiredString(
      req.body.patientName ?? patientMember?.name ?? req.user.displayName,
      'patientName',
      { maxLength: 140 },
    );
    const patientPhone =
      parseOptionalString(req.body.patientPhone, 'patientPhone', {
        defaultValue: patientMember?.phone || req.user.phone || '',
      }) || '';
    const patientAge = parseNumber(
      req.body.patientAge !== undefined ? req.body.patientAge : patientMember?.age,
      'patientAge',
      { required: false, min: 0, max: 130, integer: true, defaultValue: null },
    );
    const patientGender = parseOptionalString(
      req.body.patientGender !== undefined ? req.body.patientGender : patientMember?.gender,
      'patientGender',
      { defaultValue: null, allowNull: true, maxLength: 32 },
    );

    const doctor = await prisma.medicalDoctor.findUnique({
      where: { id: doctorId },
      include: {
        facility: true,
        schedules: { orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }] },
        overrides: { where: { dateStr: appointmentDate } },
      },
    });

    if (!doctor || !doctor.facility) {
      throw ApiError.notFound('Doctor not found');
    }

    let appointment = null;

    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        appointment = await prisma.$transaction(async (tx) => {
          const reservation = await reserveSlotOrTokenInTx(tx, {
            doctor,
            appointmentDate,
            requestedBookingMode,
            requestedSlotStart: req.body.slotStartTime,
            requestedSession,
          });

          const created = await tx.clinicAppointment.create({
            data: {
              bookingCode: generateBookingCode(),
              facilityId: doctor.facilityId,
              doctorId: doctor.id,
              userId: req.user.id,
              patientMemberId: patientMember ? patientMember.id : null,
              isWalkIn: false,
              patientName,
              patientPhone,
              patientAge,
              patientGender,
              appointmentDate,
              session: reservation.session,
              slotStartTime: reservation.slotStartTime,
              slotEndTime: reservation.slotEndTime,
              bookingMode: reservation.bookingMode,
              tokenNumber: reservation.tokenNumber,
              activeSlotKey: reservation.activeSlotKey,
              activeTokenKey: reservation.activeTokenKey,
              symptomsNote,
              consultationFee: doctor.consultationFee,
              estimatedReachMin,
              status: 'CONFIRMED',
            },
            include: {
              doctor: {
                select: {
                  id: true,
                  name: true,
                  qualification: true,
                  specialty: true,
                  bookingMode: true,
                  consultationFee: true,
                  currentServingToken: true,
                  delayMinutes: true,
                },
              },
              facility: {
                select: {
                  id: true,
                  ownerId: true,
                  name: true,
                  locality: true,
                  address: true,
                  phone: true,
                  lat: true,
                  lng: true,
                },
              },
            },
          });

          await tx.medicalFacility.update({
            where: { id: doctor.facilityId },
            data: { appointmentsCount: { increment: 1 } },
          });

          return created;
        }, TX_OPTS);
        break;
      } catch (err) {
        if (isP2002OnFields(err, ['activeSlotKey', 'activeTokenKey'])) {
          throw ApiError.conflict('Slot already booked — pick another time');
        }
        if (isP2002OnFields(err, ['bookingCode']) && attempt < 2) {
          continue;
        }
        throw err;
      }
    }

    const slotLabel = appointment.tokenNumber
      ? `Token #${appointment.tokenNumber}`
      : appointment.slotStartTime;

    const notifications = [
      {
        userId: req.user.id,
        type: 'MED_APPOINTMENT_CONFIRMED',
        title: 'Appointment Confirmed',
        body: `${appointment.bookingCode}: Confirmed with ${appointment.doctor.name} at ${appointment.facility.name} on ${appointment.appointmentDate} (${slotLabel}).`,
        actionUrl: `/med/appointments/${appointment.id}`,
      },
    ];
    if (appointment.facility.ownerId !== req.user.id) {
      notifications.push({
        userId: appointment.facility.ownerId,
        type: 'MED_APPOINTMENT_CONFIRMED',
        title: 'New Patient Booking',
        body: `${appointment.patientName} booked ${appointment.doctor.name} on ${appointment.appointmentDate} (${slotLabel}) [${appointment.bookingCode}].`,
        actionUrl: `/med/desk/appointments?date=${appointment.appointmentDate}`,
      });
    }
    await notifyMany(notifications);

    emitMedEvent(req, `facility:${appointment.facilityId}`, 'med_slot_booked', {
      facilityId: appointment.facilityId,
      doctorId: appointment.doctorId,
      appointmentDate: appointment.appointmentDate,
      slotStartTime: appointment.slotStartTime,
      tokenNumber: appointment.tokenNumber,
      bookingMode: appointment.bookingMode,
    });

    return ApiResponse.created(res, appointment, 'Appointment booked successfully');
  } catch (err) {
    next(err);
  }
};

const getMyAppointments = async (req, res, next) => {
  try {
    const appointments = await prisma.clinicAppointment.findMany({
      where: { userId: req.user.id },
      orderBy: [{ appointmentDate: 'desc' }, { slotStartTime: 'desc' }, { createdAt: 'desc' }],
      include: {
        doctor: {
          select: {
            id: true,
            name: true,
            qualification: true,
            specialty: true,
            bookingMode: true,
            consultationFee: true,
            currentServingToken: true,
            delayMinutes: true,
            avatarUrl: true,
          },
        },
        facility: {
          select: {
            id: true,
            name: true,
            facilityType: true,
            locality: true,
            address: true,
            phone: true,
            timezone: true,
            lat: true,
            lng: true,
          },
        },
        patientMember: {
          select: { id: true, name: true, relation: true },
        },
        review: {
          select: { id: true, overallRating: true },
        },
      },
    });

    const todayStr = getLocalDateParts(DEFAULT_TIMEZONE).dateStr;
    const activeSet = new Set(ACTIVE_APPOINTMENT_STATUSES);

    const upcoming = [];
    const past = [];

    for (const appt of appointments) {
      const enriched = {
        ...appt,
        reviewSubmitted: Boolean(appt.review),
      };
      if (activeSet.has(appt.status) && appt.appointmentDate >= todayStr) {
        upcoming.push(enriched);
      } else {
        past.push(enriched);
      }
    }

    upcoming.sort(
      (a, b) =>
        a.appointmentDate.localeCompare(b.appointmentDate) ||
        a.slotStartTime.localeCompare(b.slotStartTime),
    );

    return ApiResponse.success(res, { upcoming, past });
  } catch (err) {
    next(err);
  }
};

const cancelAppointment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const cancelReason = parseOptionalString(
      req.body?.cancelReason ?? req.body?.reason,
      'cancelReason',
      {
        defaultValue: 'Cancelled by user',
        maxLength: 400,
      },
    );

    const existing = await prisma.clinicAppointment.findUnique({
      where: { id },
      include: {
        facility: { select: { id: true, ownerId: true, name: true } },
        doctor: { select: { id: true, name: true } },
      },
    });

    if (!existing) {
      throw ApiError.notFound('Appointment not found');
    }

    const isOwner = existing.facility.ownerId === req.user.id;
    const isPatient = existing.userId === req.user.id;
    if (!isOwner && !isPatient) {
      throw ApiError.forbidden('You do not have permission to cancel this appointment');
    }

    if (existing.status === 'CANCELLED') {
      throw ApiError.badRequest('Appointment is already cancelled');
    }
    if (existing.status === 'COMPLETED') {
      throw ApiError.badRequest('Completed appointments cannot be cancelled');
    }

    const updated = await prisma.clinicAppointment.update({
      where: { id },
      data: {
        status: 'CANCELLED',
        activeSlotKey: null,
        activeTokenKey: null,
        cancelReason,
      },
    });

    if (isPatient && existing.facility.ownerId !== req.user.id) {
      await notify({
        userId: existing.facility.ownerId,
        type: 'SYSTEM',
        title: 'Appointment Cancelled',
        body: `${existing.patientName} cancelled ${existing.bookingCode} (${existing.appointmentDate} ${existing.slotStartTime}).`,
        actionUrl: `/med/desk/appointments?date=${existing.appointmentDate}`,
      });
    } else if (isOwner && existing.userId && existing.userId !== req.user.id) {
      await notify({
        userId: existing.userId,
        type: 'SYSTEM',
        title: 'Appointment Cancelled by Clinic',
        body: `Your appointment ${existing.bookingCode} at ${existing.facility.name} on ${existing.appointmentDate} was cancelled: ${cancelReason}`,
        actionUrl: '/med/appointments',
      });
    }

    await notifyWaitlistForOpenedSlot({
      doctorId: existing.doctorId,
      appointmentDate: existing.appointmentDate,
      session: existing.session,
      excludeUserId: req.user.id,
    });

    emitMedEvent(req, `facility:${existing.facilityId}`, 'med_slot_released', {
      facilityId: existing.facilityId,
      doctorId: existing.doctorId,
      appointmentDate: existing.appointmentDate,
      slotStartTime: existing.slotStartTime,
      appointmentId: existing.id,
    });

    return ApiResponse.success(res, updated, 'Appointment cancelled successfully');
  } catch (err) {
    next(err);
  }
};

const rescheduleAppointment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const newDate = parseDateYYYYMMDD(req.body.appointmentDate, 'appointmentDate', {
      required: true,
    });
    const requestedSession = parseEnum(req.body.session, MED_SESSION_PERIODS, 'session', {
      required: false,
    });
    const requestedBookingMode = parseEnum(
      req.body.bookingMode,
      MED_BOOKING_MODES,
      'bookingMode',
      { required: false },
    );

    const existing = await prisma.clinicAppointment.findUnique({
      where: { id },
      include: {
        facility: true,
        doctor: {
          include: {
            facility: true,
            schedules: { orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }] },
            overrides: true,
          },
        },
      },
    });

    if (!existing) {
      throw ApiError.notFound('Appointment not found');
    }
    if (existing.userId !== req.user.id && existing.facility.ownerId !== req.user.id) {
      throw ApiError.forbidden('You do not have permission to reschedule this appointment');
    }
    if (['COMPLETED', 'CANCELLED'].includes(existing.status)) {
      throw ApiError.badRequest(`Cannot reschedule a ${existing.status.toLowerCase()} appointment`);
    }

    let updated;
    try {
      updated = await prisma.$transaction(async (tx) => {
        const reservation = await reserveSlotOrTokenInTx(tx, {
          doctor: {
            ...existing.doctor,
            overrides: existing.doctor.overrides.filter((ov) => ov.dateStr === newDate),
          },
          appointmentDate: newDate,
          requestedBookingMode: requestedBookingMode || existing.bookingMode,
          requestedSlotStart: req.body.slotStartTime,
          requestedSession,
          excludeAppointmentId: existing.id,
        });

        return tx.clinicAppointment.update({
          where: { id: existing.id },
          data: {
            appointmentDate: newDate,
            session: reservation.session,
            slotStartTime: reservation.slotStartTime,
            slotEndTime: reservation.slotEndTime,
            bookingMode: reservation.bookingMode,
            tokenNumber: reservation.tokenNumber,
            activeSlotKey: reservation.activeSlotKey,
            activeTokenKey: reservation.activeTokenKey,
            status: 'CONFIRMED',
          },
          include: {
            doctor: {
              select: {
                id: true,
                name: true,
                specialty: true,
                consultationFee: true,
              },
            },
            facility: {
              select: {
                id: true,
                ownerId: true,
                name: true,
                locality: true,
              },
            },
          },
        });
      }, TX_OPTS);
    } catch (err) {
      if (isP2002OnFields(err, ['activeSlotKey', 'activeTokenKey'])) {
        throw ApiError.conflict('Slot already booked — pick another time');
      }
      throw err;
    }

    await notifyWaitlistForOpenedSlot({
      doctorId: existing.doctorId,
      appointmentDate: existing.appointmentDate,
      session: existing.session,
      excludeUserId: req.user.id,
    });

    const newLabel = updated.tokenNumber ? `Token #${updated.tokenNumber}` : updated.slotStartTime;
    await notify({
      userId: existing.facility.ownerId,
      type: 'MED_APPOINTMENT_CONFIRMED',
      title: 'Appointment Rescheduled',
      body: `${existing.patientName} (${existing.bookingCode}) moved to ${newDate} (${newLabel}).`,
      actionUrl: `/med/desk/appointments?date=${newDate}`,
    });

    emitMedEvent(req, `facility:${existing.facilityId}`, 'med_slot_released', {
      facilityId: existing.facilityId,
      doctorId: existing.doctorId,
      appointmentDate: existing.appointmentDate,
      slotStartTime: existing.slotStartTime,
    });
    emitMedEvent(req, `facility:${existing.facilityId}`, 'med_slot_booked', {
      facilityId: existing.facilityId,
      doctorId: existing.doctorId,
      appointmentDate: updated.appointmentDate,
      slotStartTime: updated.slotStartTime,
      tokenNumber: updated.tokenNumber,
    });

    return ApiResponse.success(res, updated, 'Appointment rescheduled successfully');
  } catch (err) {
    next(err);
  }
};

const joinWaitlist = async (req, res, next) => {
  try {
    const { doctorId } = req.params;
    const appointmentDate = parseDateYYYYMMDD(req.body.appointmentDate, 'appointmentDate', {
      required: true,
    });
    const preferredSession = parseEnum(
      req.body.preferredSession,
      MED_SESSION_PERIODS,
      'preferredSession',
      { required: false, defaultValue: null },
    );

    const doctor = await prisma.medicalDoctor.findUnique({
      where: { id: doctorId },
      select: { id: true, name: true },
    });
    if (!doctor) {
      throw ApiError.notFound('Doctor not found');
    }

    const entry = await prisma.appointmentWaitlist.upsert({
      where: {
        doctorId_userId_appointmentDate: {
          doctorId,
          userId: req.user.id,
          appointmentDate,
        },
      },
      create: {
        doctorId,
        userId: req.user.id,
        appointmentDate,
        preferredSession,
        isNotified: false,
      },
      update: {
        preferredSession,
        isNotified: false,
      },
    });

    return ApiResponse.created(res, entry, 'Added to waitlist — we will notify you if a slot opens');
  } catch (err) {
    next(err);
  }
};

const submitClinicReview = async (req, res, next) => {
  try {
    const { id } = req.params;
    const overallRating = parseNumber(req.body.overallRating, 'overallRating', {
      required: true,
      min: 1,
      max: 5,
      integer: true,
    });
    const waitTimeAccuracy = parseNumber(req.body.waitTimeAccuracy, 'waitTimeAccuracy', {
      required: false,
      min: 1,
      max: 5,
      integer: true,
      defaultValue: 5,
    });
    const cleanliness = parseNumber(req.body.cleanliness, 'cleanliness', {
      required: false,
      min: 1,
      max: 5,
      integer: true,
      defaultValue: 5,
    });
    const comment = parseOptionalString(req.body.comment, 'comment', {
      defaultValue: '',
      maxLength: 1000,
    });

    const appointment = await prisma.clinicAppointment.findUnique({
      where: { id },
      select: { id: true, userId: true, facilityId: true, status: true },
    });
    if (!appointment) {
      throw ApiError.notFound('Appointment not found');
    }
    if (appointment.userId !== req.user.id) {
      throw ApiError.forbidden('You can only review your own completed appointments');
    }
    if (appointment.status !== 'COMPLETED') {
      throw ApiError.badRequest('Reviews can only be submitted after the consultation is completed');
    }

    let result;
    try {
      result = await prisma.$transaction(async (tx) => {
        const review = await tx.medFacilityReview.create({
          data: {
            facilityId: appointment.facilityId,
            appointmentId: appointment.id,
            userId: req.user.id,
            overallRating,
            waitTimeAccuracy,
            cleanliness,
            comment,
          },
          include: {
            user: { select: SAFE_USER_SELECT },
          },
        });

        const stats = await tx.medFacilityReview.aggregate({
          where: { facilityId: appointment.facilityId },
          _avg: { overallRating: true },
          _count: { id: true },
        });

        const avgRating = Math.round((stats._avg.overallRating || overallRating) * 10) / 10;
        const facility = await tx.medicalFacility.update({
          where: { id: appointment.facilityId },
          data: {
            rating: avgRating,
            reviewCount: stats._count.id,
          },
          select: { id: true, rating: true, reviewCount: true },
        });

        return { review, facility };
      }, TX_OPTS);
    } catch (err) {
      if (err?.code === 'P2002') {
        throw ApiError.conflict('You have already reviewed this appointment');
      }
      throw err;
    }

    return ApiResponse.created(res, result, 'Thank you for reviewing your visit');
  } catch (err) {
    next(err);
  }
};

// ─── CLINIC DESK ROUTES ──────────────────────────────────────────────

const getDeskAppointments = async (req, res, next) => {
  try {
    const facility = await resolveOwnedFacility(req.user.id, req.query.facilityId);
    const tz = facility.timezone || DEFAULT_TIMEZONE;
    const dateStr =
      parseDateYYYYMMDD(req.query.date || req.query.dateStr, 'date', { required: false }) ||
      getLocalDateParts(tz).dateStr;
    const doctorId = parseOptionalString(req.query.doctorId, 'doctorId');
    const status = parseEnum(req.query.status, MED_APPOINTMENT_STATUSES, 'status', {
      required: false,
    });

    const [appointments, doctors] = await Promise.all([
      prisma.clinicAppointment.findMany({
        where: {
          facilityId: facility.id,
          appointmentDate: dateStr,
          ...(doctorId ? { doctorId } : {}),
          ...(status ? { status } : {}),
        },
        orderBy: [{ tokenNumber: 'asc' }, { slotStartTime: 'asc' }, { createdAt: 'asc' }],
        include: {
          doctor: {
            select: {
              id: true,
              name: true,
              specialty: true,
              bookingMode: true,
              currentServingToken: true,
              delayMinutes: true,
            },
          },
          user: { select: SAFE_USER_SELECT },
          patientMember: { select: { id: true, name: true, relation: true, allergies: true } },
        },
      }),
      prisma.medicalDoctor.findMany({
        where: { facilityId: facility.id },
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          name: true,
          specialty: true,
          bookingMode: true,
          currentServingToken: true,
          delayMinutes: true,
          isAvailableToday: true,
        },
      }),
    ]);

    return ApiResponse.success(res, {
      facilityId: facility.id,
      date: dateStr,
      doctors,
      appointments,
    });
  } catch (err) {
    next(err);
  }
};

const issueWalkIn = async (req, res, next) => {
  try {
    const facility = await resolveOwnedFacility(req.user.id, req.body.facilityId);
    const doctorId = parseRequiredString(req.body.doctorId, 'doctorId', { maxLength: 100 });
    const patientName = parseRequiredString(req.body.patientName, 'patientName', {
      maxLength: 140,
    });
    const patientPhone =
      parseOptionalString(req.body.patientPhone, 'patientPhone', { defaultValue: '' }) || '';
    const patientAge = parseNumber(req.body.patientAge, 'patientAge', {
      required: false,
      min: 0,
      max: 130,
      integer: true,
      defaultValue: null,
    });
    const patientGender = parseOptionalString(req.body.patientGender, 'patientGender', {
      defaultValue: null,
      allowNull: true,
    });
    const symptomsNote = parseOptionalString(req.body.symptomsNote, 'symptomsNote', {
      defaultValue: '',
      maxLength: 1000,
    });

    const tz = facility.timezone || DEFAULT_TIMEZONE;
    const todayParts = getLocalDateParts(tz);
    const appointmentDate =
      parseDateYYYYMMDD(req.body.appointmentDate, 'appointmentDate', { required: false }) ||
      todayParts.dateStr;

    const doctor = await prisma.medicalDoctor.findUnique({
      where: { id: doctorId },
      include: {
        facility: true,
        schedules: { orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }] },
        overrides: { where: { dateStr: appointmentDate } },
      },
    });

    if (!doctor || doctor.facilityId !== facility.id) {
      throw ApiError.notFound('Doctor not found in your facility');
    }

    let walkIn = null;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        walkIn = await prisma.$transaction(async (tx) => {
          let reservation;
          if (req.body.slotStartTime && doctor.bookingMode !== 'TOKEN_QUEUE') {
            reservation = await reserveSlotOrTokenInTx(tx, {
              doctor,
              appointmentDate,
              requestedBookingMode: 'TIME_SLOT',
              requestedSlotStart: req.body.slotStartTime,
            });
          } else {
            const maxTokenAgg = await tx.clinicAppointment.aggregate({
              where: { doctorId: doctor.id, appointmentDate },
              _max: { tokenNumber: true },
            });
            const tokenNumber =
              Math.max(doctor.currentServingToken || 0, maxTokenAgg._max.tokenNumber || 0) + 1;
            const nowHHmm = formatMinutesToHHmm(todayParts.nowMinutesOfDay);
            const endHHmm = formatMinutesToHHmm(
              todayParts.nowMinutesOfDay + (doctor.slotDurationMin || 15),
            );
            reservation = {
              bookingMode: 'TOKEN_QUEUE',
              slotStartTime: req.body.slotStartTime
                ? parseTimeHHmm(req.body.slotStartTime, 'slotStartTime')
                : nowHHmm,
              slotEndTime: endHHmm,
              session: inferSessionPeriod(todayParts.nowMinutesOfDay),
              tokenNumber,
              activeSlotKey: null,
              activeTokenKey: `${doctor.id}:${appointmentDate}:${tokenNumber}`,
            };
          }

          const created = await tx.clinicAppointment.create({
            data: {
              bookingCode: generateBookingCode(),
              facilityId: facility.id,
              doctorId: doctor.id,
              userId: null,
              isWalkIn: true,
              patientName,
              patientPhone,
              patientAge,
              patientGender,
              appointmentDate,
              session: reservation.session,
              slotStartTime: reservation.slotStartTime,
              slotEndTime: reservation.slotEndTime,
              bookingMode: reservation.bookingMode,
              tokenNumber: reservation.tokenNumber,
              activeSlotKey: reservation.activeSlotKey,
              activeTokenKey: reservation.activeTokenKey,
              symptomsNote,
              consultationFee: doctor.consultationFee,
              status: 'CHECKED_IN',
              checkedInAt: new Date(),
            },
            include: {
              doctor: {
                select: {
                  id: true,
                  name: true,
                  specialty: true,
                  currentServingToken: true,
                },
              },
            },
          });

          await tx.medicalFacility.update({
            where: { id: facility.id },
            data: { appointmentsCount: { increment: 1 } },
          });

          return created;
        }, TX_OPTS);
        break;
      } catch (err) {
        if (isP2002OnFields(err, ['activeSlotKey', 'activeTokenKey'])) {
          throw ApiError.conflict('Selected walk-in slot or token conflicted — please retry');
        }
        if (isP2002OnFields(err, ['bookingCode']) && attempt < 2) {
          continue;
        }
        throw err;
      }
    }

    emitMedEvent(req, `facility:${facility.id}`, 'med_slot_booked', {
      facilityId: facility.id,
      doctorId: walkIn.doctorId,
      appointmentDate: walkIn.appointmentDate,
      slotStartTime: walkIn.slotStartTime,
      tokenNumber: walkIn.tokenNumber,
      isWalkIn: true,
    });

    return ApiResponse.created(res, walkIn, 'Walk-in token issued');
  } catch (err) {
    next(err);
  }
};

const updateDeskAppointmentStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await prisma.clinicAppointment.findUnique({
      where: { id },
      include: {
        facility: true,
        doctor: { select: { id: true, name: true } },
      },
    });
    if (!existing) {
      throw ApiError.notFound('Appointment not found');
    }
    if (existing.facility.ownerId !== req.user.id) {
      throw ApiError.forbidden('You do not own this medical facility');
    }

    const nextStatus = parseEnum(req.body.status, MED_APPOINTMENT_STATUSES, 'status', {
      required: false,
    });
    const diagnosisSummary = parseOptionalString(
      req.body.diagnosisSummary,
      'diagnosisSummary',
      { maxLength: 3000 },
    );
    const prescriptionUrl = parseOptionalString(req.body.prescriptionUrl, 'prescriptionUrl', {
      allowNull: true,
      maxLength: 1000,
    });
    const medicinesJson =
      req.body.medicinesJson !== undefined
        ? parseJsonArray(req.body.medicinesJson, 'medicinesJson')
        : undefined;
    const followUpDate = parseOptionalDate(req.body.followUpDate, 'followUpDate');

    const updateData = {};
    if (nextStatus !== undefined) {
      updateData.status = nextStatus;
      if (nextStatus === 'CHECKED_IN' && !existing.checkedInAt) {
        updateData.checkedInAt = new Date();
      }
      if (nextStatus === 'COMPLETED' && !existing.completedAt) {
        updateData.completedAt = new Date();
      }
      if (RELEASE_KEY_STATUSES.has(nextStatus)) {
        updateData.activeSlotKey = null;
        updateData.activeTokenKey = null;
      }
    }
    if (diagnosisSummary !== undefined) updateData.diagnosisSummary = diagnosisSummary;
    if (prescriptionUrl !== undefined) updateData.prescriptionUrl = prescriptionUrl;
    if (medicinesJson !== undefined) updateData.medicinesJson = medicinesJson;
    if (followUpDate !== undefined) updateData.followUpDate = followUpDate;

    const updated = await prisma.clinicAppointment.update({
      where: { id },
      data: updateData,
      include: {
        doctor: { select: { id: true, name: true, specialty: true } },
        facility: { select: { id: true, name: true } },
      },
    });

    const rxAdded =
      Boolean(prescriptionUrl) ||
      (Array.isArray(medicinesJson) && medicinesJson.length > 0);
    if (rxAdded && existing.userId) {
      await notify({
        userId: existing.userId,
        type: 'MED_PRESCRIPTION_READY',
        title: 'Prescription Ready',
        body: `Dr. ${existing.doctor.name} (${existing.facility.name}) added your prescription & visit summary for ${existing.bookingCode}.`,
        actionUrl: `/med/locker`,
      });
    }

    if (nextStatus && RELEASE_KEY_STATUSES.has(nextStatus)) {
      await notifyWaitlistForOpenedSlot({
        doctorId: existing.doctorId,
        appointmentDate: existing.appointmentDate,
        session: existing.session,
        excludeUserId: existing.userId,
      });
      emitMedEvent(req, `facility:${existing.facilityId}`, 'med_slot_released', {
        facilityId: existing.facilityId,
        doctorId: existing.doctorId,
        appointmentDate: existing.appointmentDate,
        slotStartTime: existing.slotStartTime,
      });
    }

    emitMedEvent(req, `facility:${existing.facilityId}`, 'med_appointment_updated', {
      facilityId: existing.facilityId,
      appointmentId: updated.id,
      status: updated.status,
    });
    if (existing.userId) {
      emitMedEvent(req, `user:${existing.userId}`, 'med_appointment_updated', {
        appointmentId: updated.id,
        status: updated.status,
      });
    }

    return ApiResponse.success(res, updated, 'Appointment updated successfully');
  } catch (err) {
    next(err);
  }
};

const advanceDoctorToken = async (req, res, next) => {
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

    const tz = doctor.facility.timezone || DEFAULT_TIMEZONE;
    const dateStr =
      parseDateYYYYMMDD(req.body?.date || req.query?.date, 'date', { required: false }) ||
      getLocalDateParts(tz).dateStr;
    const explicitToken = parseNumber(
      req.body?.tokenNumber ?? req.body?.nextToken,
      'tokenNumber',
      {
        required: false,
        min: 0,
        max: 1000,
        integer: true,
      },
    );

    const waitingList = await prisma.clinicAppointment.findMany({
      where: {
        doctorId: doctor.id,
        appointmentDate: dateStr,
        status: { in: ['PENDING', 'CONFIRMED', 'CHECKED_IN'] },
        tokenNumber: { gt: doctor.currentServingToken },
      },
      orderBy: { tokenNumber: 'asc' },
    });

    const nextServingToken =
      explicitToken !== undefined
        ? explicitToken
        : waitingList.length > 0
          ? waitingList[0].tokenNumber
          : doctor.currentServingToken + 1;

    const updatedDoctor = await prisma.$transaction(async (tx) => {
      // Complete previously active consultation token if advancing forward
      if (doctor.currentServingToken > 0 && nextServingToken > doctor.currentServingToken) {
        await tx.clinicAppointment.updateMany({
          where: {
            doctorId: doctor.id,
            appointmentDate: dateStr,
            tokenNumber: { lte: doctor.currentServingToken },
            status: 'IN_CONSULTATION',
          },
          data: { status: 'COMPLETED', completedAt: new Date() },
        });
      }

      // Move current target token to IN_CONSULTATION if an active booking exists
      await tx.clinicAppointment.updateMany({
        where: {
          doctorId: doctor.id,
          appointmentDate: dateStr,
          tokenNumber: nextServingToken,
          status: { in: ['PENDING', 'CONFIRMED', 'CHECKED_IN'] },
        },
        data: { status: 'IN_CONSULTATION' },
      });

      return tx.medicalDoctor.update({
        where: { id: doctor.id },
        data: { currentServingToken: nextServingToken },
      });
    }, TX_OPTS);

    // Notify next 2 waiting patients
    const nextTwo = waitingList
      .filter((a) => a.tokenNumber > nextServingToken && a.userId)
      .slice(0, 2);

    if (nextTwo.length > 0) {
      await notifyMany(
        nextTwo.map((appt) => ({
          userId: appt.userId,
          type: 'MED_TOKEN_NEAR',
          title: 'Your Token Is Coming Up!',
          body: `Now serving Token #${nextServingToken} for ${doctor.name} at ${doctor.facility.name}. Your Token #${appt.tokenNumber} is next!`,
          actionUrl: `/med/appointments/${appt.id}`,
        })),
      );
    }

    emitMedEvent(req, `facility:${doctor.facilityId}`, 'med_token_advanced', {
      facilityId: doctor.facilityId,
      doctorId: doctor.id,
      currentServingToken: nextServingToken,
      dateStr,
    });

    return ApiResponse.success(
      res,
      {
        doctorId: doctor.id,
        currentServingToken: updatedDoctor.currentServingToken,
        notifiedPatients: nextTwo.length,
        date: dateStr,
      },
      `Now serving Token #${updatedDoctor.currentServingToken}`,
    );
  } catch (err) {
    next(err);
  }
};

const setDoctorDelay = async (req, res, next) => {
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

    const delayMinutes = parseNumber(req.body.delayMinutes, 'delayMinutes', {
      required: true,
      min: 0,
      max: 240,
      integer: true,
    });
    const reason = parseOptionalString(req.body.reason, 'reason', { defaultValue: '' });

    const updated = await prisma.medicalDoctor.update({
      where: { id: doctor.id },
      data: {
        delayMinutes,
        delayUpdatedAt: new Date(),
      },
    });

    const tz = doctor.facility.timezone || DEFAULT_TIMEZONE;
    const todayStr = getLocalDateParts(tz).dateStr;

    const remainingPatients = await prisma.clinicAppointment.findMany({
      where: {
        doctorId: doctor.id,
        appointmentDate: todayStr,
        status: { in: ['PENDING', 'CONFIRMED', 'CHECKED_IN'] },
        userId: { not: null },
      },
      select: { id: true, userId: true, slotStartTime: true },
    });

    if (remainingPatients.length > 0) {
      const delayMsg =
        delayMinutes > 0
          ? `Dr. ${doctor.name} at ${doctor.facility.name} is running ~${delayMinutes} mins late${reason ? ` (${reason})` : ''}.`
          : `Dr. ${doctor.name} at ${doctor.facility.name} is back on schedule.`;

      await notifyMany(
        remainingPatients.map((appt) => ({
          userId: appt.userId,
          type: 'MED_DOCTOR_DELAY',
          title: delayMinutes > 0 ? `Schedule Delay (+${delayMinutes}m)` : 'Doctor Back On Time',
          body: delayMsg,
          actionUrl: `/med/appointments/${appt.id}`,
        })),
      );
    }

    emitMedEvent(req, `facility:${doctor.facilityId}`, 'med_doctor_delayed', {
      facilityId: doctor.facilityId,
      doctorId: doctor.id,
      delayMinutes: updated.delayMinutes,
      delayUpdatedAt: updated.delayUpdatedAt,
      reason,
    });

    return ApiResponse.success(
      res,
      {
        doctorId: doctor.id,
        delayMinutes: updated.delayMinutes,
        delayUpdatedAt: updated.delayUpdatedAt,
        notifiedPatients: remainingPatients.length,
      },
      'Doctor delay updated',
    );
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createAppointment,
  getMyAppointments,
  cancelAppointment,
  rescheduleAppointment,
  joinWaitlist,
  submitClinicReview,
  getDeskAppointments,
  issueWalkIn,
  updateDeskAppointmentStatus,
  advanceDoctorToken,
  setDoctorDelay,
};
