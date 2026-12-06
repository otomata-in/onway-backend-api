const DEFAULT_TIMEZONE = 'Asia/Kolkata';

const ACTIVE_STATUS_SET = new Set([
  'PENDING',
  'CONFIRMED',
  'CHECKED_IN',
  'IN_CONSULTATION',
]);

const pad2 = (n) => String(n).padStart(2, '0');

/**
 * Parses 'HH:mm' into minutes from midnight [0..1440].
 */
function parseTimeToMinutes(hhmm) {
  if (typeof hhmm !== 'string') return null;
  const match = /^([01]?\d|2[0-4]):([0-5]\d)$/.exec(hhmm.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  const total = hours * 60 + minutes;
  return total <= 1440 ? total : null;
}

/**
 * Formats minutes from midnight into 'HH:mm'.
 */
function formatMinutesToHHmm(totalMinutes) {
  const clamped = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${pad2(h)}:${pad2(m)}`;
}

/**
 * Formats minutes from midnight into '9:30 AM' style 12-hour string.
 */
function formatMinutesTo12h(totalMinutes) {
  if (totalMinutes === 1440) return '12:00 AM';
  const clamped = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h24 = Math.floor(clamped / 60);
  const m = clamped % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${pad2(m)} ${period}`;
}

/**
 * Infers MedSessionPeriod from minutes-of-day or 'HH:mm'.
 */
function inferSessionPeriod(timeOrMinutes) {
  const minutes =
    typeof timeOrMinutes === 'number'
      ? timeOrMinutes
      : parseTimeToMinutes(timeOrMinutes);
  if (minutes === null) return 'MORNING';
  if (minutes < 12 * 60) return 'MORNING';
  if (minutes < 16 * 60) return 'AFTERNOON';
  if (minutes < 21 * 60) return 'EVENING';
  return 'NIGHT';
}

/**
 * Safely computes dayOfWeek (0=Sun..6=Sat) from 'YYYY-MM-DD' using UTC calendar math.
 */
function getDayOfWeekFromDateStr(dateStr) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || '').trim());
  if (!match) return 0;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

/**
 * Returns timezone-local calendar and clock parts using Intl.DateTimeFormat,
 * with deterministic IST (+05:30) fallback if an unknown timezone is supplied.
 */
function getLocalDateParts(
  timezone = DEFAULT_TIMEZONE,
  targetDateStr = undefined,
  referenceDate = new Date(),
) {
  const safeRef = referenceDate instanceof Date ? referenceDate : new Date(referenceDate);
  let year;
  let month;
  let day;
  let hour;
  let minute;

  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone || DEFAULT_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    });
    const partsMap = {};
    for (const part of formatter.formatToParts(safeRef)) {
      if (part.type !== 'literal') {
        partsMap[part.type] = part.value;
      }
    }
    year = Number(partsMap.year);
    month = Number(partsMap.month);
    day = Number(partsMap.day);
    hour = Number(partsMap.hour) % 24;
    minute = Number(partsMap.minute);
  } catch (_err) {
    // Fallback to fixed +05:30 IST offset
    const istDate = new Date(safeRef.getTime() + 330 * 60 * 1000);
    year = istDate.getUTCFullYear();
    month = istDate.getUTCMonth() + 1;
    day = istDate.getUTCDate();
    hour = istDate.getUTCHours();
    minute = istDate.getUTCMinutes();
  }

  const todayDateStr = `${year}-${pad2(month)}-${pad2(day)}`;
  const nowMinutesOfDay = hour * 60 + minute;
  const effectiveDateStr = targetDateStr ? String(targetDateStr).trim() : todayDateStr;

  return {
    dateStr: effectiveDateStr,
    dayOfWeek: getDayOfWeekFromDateStr(effectiveDateStr),
    nowMinutesOfDay,
    isToday: effectiveDateStr === todayDateStr,
  };
}

function buildClosedResult({ dateStr, dayOfWeek, isToday, closedReason }) {
  return {
    dateStr,
    dayOfWeek,
    isToday,
    isClosed: true,
    closedReason: closedReason || 'Closed today',
    slots: [],
    consultingStatus: 'CLOSED_TODAY',
    todayHoursLabel: 'Closed today',
    nextOpensAt: null,
    totalFreeSlotsToday: 0,
    reachableSlotsCount: 0,
    nextAvailableSlot: null,
    previewSlots: [],
    tokenSummary: null,
  };
}

/**
 * Generates discrete HH:mm consultation slots, live consulting status,
 * reachability indicators, and token-queue wait metrics for one doctor on a date.
 */
function generateDoctorSlotsForDate({
  doctor = {},
  schedules = [],
  overrides = [],
  activeAppointments = [],
  dateStr,
  nowParts,
  etaMin = 0,
}) {
  const effectiveParts =
    nowParts || getLocalDateParts(doctor?.facility?.timezone || DEFAULT_TIMEZONE, dateStr);
  const effectiveDateStr = dateStr || effectiveParts.dateStr;
  const dayOfWeek = getDayOfWeekFromDateStr(effectiveDateStr);
  const isToday = Boolean(
    effectiveParts.isToday &&
      (!effectiveParts.dateStr || effectiveParts.dateStr === effectiveDateStr),
  );
  const isPastDate = Boolean(effectiveParts.isPastDate);
  const nowMinutesOfDay = Number.isFinite(Number(effectiveParts.nowMinutesOfDay))
    ? Number(effectiveParts.nowMinutesOfDay)
    : 0;
  const safeEtaMin = Math.max(0, Number.isFinite(Number(etaMin)) ? Number(etaMin) : 0);

  // 1. Check date-specific override
  const override = (overrides || []).find((ov) => ov && ov.dateStr === effectiveDateStr);
  if (override && override.isClosed) {
    return buildClosedResult({
      dateStr: effectiveDateStr,
      dayOfWeek,
      isToday,
      closedReason: override.reason || 'Closed today',
    });
  }

  // Respect explicit doctor.isAvailableToday === false for today unless overridden open
  if (isToday && doctor.isAvailableToday === false && (!override || override.isClosed !== false)) {
    return buildClosedResult({
      dateStr: effectiveDateStr,
      dayOfWeek,
      isToday,
      closedReason: 'Doctor unavailable today',
    });
  }

  // 2. Resolve active schedule windows
  const is24x7 = Boolean(doctor.is24x7 || doctor?.facility?.is24x7);
  let activeRules = [];

  if (override && !override.isClosed && override.customStartTime && override.customEndTime) {
    activeRules = [
      {
        dayOfWeek,
        session: inferSessionPeriod(override.customStartTime),
        startTime: override.customStartTime,
        endTime: override.customEndTime,
        slotDurationMin: doctor.slotDurationMin || 15,
        maxTokens: 40,
        isActive: true,
      },
    ];
  } else {
    activeRules = (schedules || [])
      .filter((r) => r && r.dayOfWeek === dayOfWeek && r.isActive !== false)
      .slice();
  }

  if (activeRules.length === 0 && is24x7) {
    activeRules = [
      {
        dayOfWeek,
        session: 'MORNING',
        startTime: '00:00',
        endTime: '23:59',
        slotDurationMin: doctor.slotDurationMin || 20,
        maxTokens: 100,
        isActive: true,
      },
    ];
  }

  const parsedRules = activeRules
    .map((rule) => {
      const startMin = parseTimeToMinutes(rule.startTime);
      const endMin = parseTimeToMinutes(rule.endTime);
      if (startMin === null || endMin === null || endMin <= startMin) return null;
      return {
        ...rule,
        startMin,
        endMin,
        slotDurationMin: Math.max(5, Math.min(120, Number(rule.slotDurationMin || doctor.slotDurationMin || 15))),
        maxTokens: Math.max(1, Number(rule.maxTokens || 25)),
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.startMin - b.startMin);

  if (parsedRules.length === 0) {
    return buildClosedResult({
      dateStr: effectiveDateStr,
      dayOfWeek,
      isToday,
      closedReason: 'No consultation hours scheduled',
    });
  }

  // 3. Collect active bookings for dateStr
  const relevantAppointments = (activeAppointments || []).filter((appt) => {
    if (!appt) return false;
    if (appt.appointmentDate && appt.appointmentDate !== effectiveDateStr) return false;
    return !appt.status || ACTIVE_STATUS_SET.has(appt.status);
  });

  const bookedStartTimes = new Set(
    relevantAppointments.map((a) => a.slotStartTime).filter(Boolean),
  );

  // 4. Generate discrete HH:mm slots across active rules
  const slots = [];
  const seenStartTimes = new Set();
  const minReachableMin = nowMinutesOfDay + safeEtaMin + 5;

  for (const rule of parsedRules) {
    for (let m = rule.startMin; m + rule.slotDurationMin <= rule.endMin; m += rule.slotDurationMin) {
      const startTime = formatMinutesToHHmm(m);
      if (seenStartTimes.has(startTime)) continue;
      seenStartTimes.add(startTime);

      const endTime = formatMinutesToHHmm(m + rule.slotDurationMin);
      const isBooked = bookedStartTimes.has(startTime);
      const isPast = isPastDate || (isToday && m < nowMinutesOfDay);
      const isReachable = isPastDate ? false : isToday ? m >= minReachableMin : true;

      slots.push({
        startTime,
        endTime,
        label: formatMinutesTo12h(m),
        session: rule.session || inferSessionPeriod(m),
        isBooked,
        isPast,
        isReachable,
        isAvailable: !isBooked && !isPast,
      });
    }
  }

  // 5. Compute consultingStatus, todayHoursLabel, nextOpensAt
  const coversFullDay = parsedRules.some((r) => r.startMin === 0 && r.endMin >= 1435);
  const todayHoursLabel =
    is24x7 && coversFullDay
      ? 'Open 24×7'
      : parsedRules
          .map((r) => `${formatMinutesTo12h(r.startMin)} - ${formatMinutesTo12h(r.endMin)}`)
          .join(' • ');

  let consultingStatus = 'CLOSED_TODAY';
  let nextOpensAt = null;

  if (isPastDate) {
    consultingStatus = 'CLOSED_TODAY';
  } else if (is24x7 && coversFullDay) {
    consultingStatus = 'OPEN_24X7';
  } else if (!isToday) {
    consultingStatus = 'OPENS_LATER';
    nextOpensAt = formatMinutesTo12h(parsedRules[0].startMin);
  } else {
    const activeWindow = parsedRules.find(
      (r) => r.startMin <= nowMinutesOfDay && nowMinutesOfDay < r.endMin,
    );
    if (activeWindow) {
      const minsRemaining = activeWindow.endMin - nowMinutesOfDay;
      consultingStatus = minsRemaining <= 30 ? 'CLOSING_SOON' : 'OPEN_NOW';
    } else {
      const upcomingWindow = parsedRules.find((r) => r.startMin > nowMinutesOfDay);
      if (upcomingWindow) {
        const hadEarlierWindow = parsedRules.some((r) => r.endMin <= nowMinutesOfDay);
        consultingStatus = hadEarlierWindow ? 'ON_BREAK' : 'OPENS_LATER';
        nextOpensAt = formatMinutesTo12h(upcomingWindow.startMin);
      } else {
        consultingStatus = 'CLOSED_TODAY';
      }
    }
  }

  // 6. Summaries
  const freeSlots = slots.filter((s) => !s.isBooked && !s.isPast);
  const reachableFreeSlots = freeSlots.filter((s) => s.isReachable);
  const nextAvailableSlot = reachableFreeSlots[0] || null;
  const previewSlots = reachableFreeSlots.slice(0, 5);

  // 7. Token summary for TOKEN_QUEUE / BOTH doctors
  let tokenSummary = null;
  if (doctor.bookingMode === 'TOKEN_QUEUE' || doctor.bookingMode === 'BOTH') {
    const currentServingToken = isToday ? Math.max(0, Number(doctor.currentServingToken || 0)) : 0;
    const tokenNumbers = relevantAppointments
      .map((a) => Number(a.tokenNumber))
      .filter((n) => Number.isFinite(n) && n > 0);
    const maxActiveToken = tokenNumbers.length > 0 ? Math.max(...tokenNumbers) : 0;
    const highestToken = Math.max(currentServingToken, maxActiveToken);
    const waitingCount = relevantAppointments.filter(
      (a) => a.tokenNumber == null || Number(a.tokenNumber) > currentServingToken,
    ).length;
    const maxTokens = parsedRules.reduce((sum, r) => sum + r.maxTokens, 0);
    const avgMinutesPerPatient = parsedRules[0].slotDurationMin;
    const delayMinutes = isToday ? Math.max(0, Number(doctor.delayMinutes || 0)) : 0;
    const estimatedWaitMin =
      consultingStatus === 'CLOSED_TODAY'
        ? null
        : waitingCount * avgMinutesPerPatient + delayMinutes;

    let estimatedCallTime = null;
    if (estimatedWaitMin !== null) {
      const upcomingWindow = parsedRules.find((r) => r.endMin > nowMinutesOfDay) || parsedRules[0];
      const baseStartMin = isToday
        ? Math.max(nowMinutesOfDay, upcomingWindow.startMin)
        : parsedRules[0].startMin;
      estimatedCallTime = formatMinutesTo12h(baseStartMin + estimatedWaitMin);
    }

    tokenSummary = {
      currentServingToken,
      nextTokenNumber: highestToken + 1,
      waitingCount,
      maxTokens,
      tokensRemaining: Math.max(0, maxTokens - highestToken),
      avgMinutesPerPatient,
      delayMinutes,
      estimatedWaitMin,
      estimatedCallTime,
    };
  }

  return {
    dateStr: effectiveDateStr,
    dayOfWeek,
    isToday,
    isClosed: false,
    closedReason: null,
    slots,
    consultingStatus,
    todayHoursLabel,
    nextOpensAt,
    totalFreeSlotsToday: freeSlots.length,
    reachableSlotsCount: reachableFreeSlots.length,
    nextAvailableSlot,
    previewSlots,
    tokenSummary,
  };
}

module.exports = {
  DEFAULT_TIMEZONE,
  parseTimeToMinutes,
  formatMinutesToHHmm,
  formatMinutesTo12h,
  inferSessionPeriod,
  getDayOfWeekFromDateStr,
  getLocalDateParts,
  generateDoctorSlotsForDate,
};
