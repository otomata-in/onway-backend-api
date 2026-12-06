const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const {
  getLocalDateParts,
  getDayOfWeekFromDateStr,
  generateDoctorSlotsForDate,
} = require('../src/modules/med/med.slotEngine');

const {
  computeMultiModalEta,
  etaForTransport,
} = require('../src/modules/med/med.etaService');

const {
  MED_SPECIALTIES,
  matchSpecialtiesFromQuery,
} = require('../src/modules/med/med.validation');

describe('Med Slot Engine & Timezone Helpers', () => {
  it('converts UTC timestamps across midnight accurately to IST (Asia/Kolkata)', () => {
    // 2026-12-06 20:00:00 UTC === 2026-12-07 01:30:00 IST (Monday, dayOfWeek=1)
    const utcEvening = new Date('2026-12-06T20:00:00Z');
    const parts = getLocalDateParts('Asia/Kolkata', undefined, utcEvening);

    assert.equal(parts.dateStr, '2026-12-07');
    assert.equal(parts.dayOfWeek, 1);
    assert.equal(parts.nowMinutesOfDay, 90);
    assert.equal(parts.isToday, true);

    const futureParts = getLocalDateParts('Asia/Kolkata', '2026-12-08', utcEvening);
    assert.equal(futureParts.dateStr, '2026-12-08');
    assert.equal(futureParts.dayOfWeek, 2);
    assert.equal(futureParts.isToday, false);
  });

  it('computes dayOfWeek safely regardless of host timezone', () => {
    assert.equal(getDayOfWeekFromDateStr('2026-12-06'), 0); // Sunday
    assert.equal(getDayOfWeekFromDateStr('2026-12-07'), 1); // Monday
    assert.equal(getDayOfWeekFromDateStr('2026-12-12'), 6); // Saturday
  });

  it('generates morning and evening slots without generating slots inside afternoon break gap', () => {
    const doctor = { id: 'doc-1', bookingMode: 'TIME_SLOT', slotDurationMin: 30 };
    const schedules = [
      { dayOfWeek: 1, session: 'MORNING', startTime: '09:30', endTime: '13:00', slotDurationMin: 30, isActive: true },
      { dayOfWeek: 1, session: 'EVENING', startTime: '16:30', endTime: '20:30', slotDurationMin: 30, isActive: true },
    ];
    const nowParts = {
      dateStr: '2026-12-07',
      dayOfWeek: 1,
      nowMinutesOfDay: 14 * 60, // 2:00 PM during afternoon break
      isToday: true,
    };

    const result = generateDoctorSlotsForDate({
      doctor,
      schedules,
      overrides: [],
      activeAppointments: [],
      dateStr: '2026-12-07',
      nowParts,
      etaMin: 15,
    });

    assert.equal(result.isClosed, false);
    assert.equal(result.consultingStatus, 'ON_BREAK');
    assert.equal(result.nextOpensAt, '4:30 PM');
    assert.equal(result.todayHoursLabel, '9:30 AM - 1:00 PM • 4:30 PM - 8:30 PM');

    // Morning: 09:30..12:30 (7 slots), Evening: 16:30..20:00 (8 slots) = 15 slots
    assert.equal(result.slots.length, 15);
    assert.equal(result.slots.some((s) => s.startTime >= '13:00' && s.startTime < '16:30'), false);
    // At 14:00 + 15 + 5 = 14:20, all 8 evening slots (>= 16:30) are free & reachable
    assert.equal(result.totalFreeSlotsToday, 8);
    assert.equal(result.reachableSlotsCount, 8);
    assert.equal(result.nextAvailableSlot.startTime, '16:30');
    assert.equal(result.previewSlots.length, 5);
    assert.equal(result.tokenSummary, null);
  });

  it('handles CLOSED_TODAY override and custom hours override accurately', () => {
    const doctor = { id: 'doc-1', bookingMode: 'TIME_SLOT', slotDurationMin: 15 };
    const schedules = [
      { dayOfWeek: 1, session: 'MORNING', startTime: '09:00', endTime: '13:00', slotDurationMin: 15, isActive: true },
    ];

    const closedRes = generateDoctorSlotsForDate({
      doctor,
      schedules,
      overrides: [{ dateStr: '2026-12-07', isClosed: true, reason: 'Annual Conference' }],
      activeAppointments: [],
      dateStr: '2026-12-07',
      nowParts: { dateStr: '2026-12-07', dayOfWeek: 1, nowMinutesOfDay: 500, isToday: true },
      etaMin: 10,
    });

    assert.deepEqual(closedRes, {
      dateStr: '2026-12-07',
      dayOfWeek: 1,
      isToday: true,
      isClosed: true,
      closedReason: 'Annual Conference',
      slots: [],
      consultingStatus: 'CLOSED_TODAY',
      todayHoursLabel: 'Closed today',
      nextOpensAt: null,
      totalFreeSlotsToday: 0,
      reachableSlotsCount: 0,
      nextAvailableSlot: null,
      previewSlots: [],
      tokenSummary: null,
    });

    const customRes = generateDoctorSlotsForDate({
      doctor,
      schedules,
      overrides: [
        { dateStr: '2026-12-07', isClosed: false, customStartTime: '10:00', customEndTime: '11:00' },
      ],
      activeAppointments: [],
      dateStr: '2026-12-07',
      nowParts: { dateStr: '2026-12-07', dayOfWeek: 1, nowMinutesOfDay: 9 * 60, isToday: true },
      etaMin: 0,
    });

    assert.equal(customRes.isClosed, false);
    assert.equal(customRes.consultingStatus, 'OPENS_LATER');
    assert.equal(customRes.nextOpensAt, '10:00 AM');
    assert.equal(customRes.slots.length, 4);
    assert.equal(customRes.todayHoursLabel, '10:00 AM - 11:00 AM');
  });

  it('enforces 5-min reachability buffer on today and allows all future-date slots', () => {
    const doctor = { id: 'doc-1', bookingMode: 'TIME_SLOT', slotDurationMin: 15 };
    const schedules = [
      { dayOfWeek: 1, session: 'MORNING', startTime: '09:30', endTime: '11:30', slotDurationMin: 15, isActive: true },
    ];
    // 10:00 AM (600 min) + eta 20 + 5 buffer = 625 (10:25 AM) -> 10:00 and 10:15 unreachable, 10:30 reachable
    const todayRes = generateDoctorSlotsForDate({
      doctor,
      schedules,
      overrides: [],
      activeAppointments: [
        { appointmentDate: '2026-12-07', slotStartTime: '10:30', status: 'CONFIRMED' },
        { appointmentDate: '2026-12-07', slotStartTime: '10:45', status: 'CANCELLED' },
      ],
      dateStr: '2026-12-07',
      nowParts: { dateStr: '2026-12-07', dayOfWeek: 1, nowMinutesOfDay: 10 * 60, isToday: true },
      etaMin: 20,
    });

    assert.equal(todayRes.consultingStatus, 'OPEN_NOW');
    const slot1000 = todayRes.slots.find((s) => s.startTime === '10:00');
    const slot1015 = todayRes.slots.find((s) => s.startTime === '10:15');
    const slot1030 = todayRes.slots.find((s) => s.startTime === '10:30');
    const slot1045 = todayRes.slots.find((s) => s.startTime === '10:45');

    assert.equal(slot1000.isReachable, false);
    assert.equal(slot1015.isReachable, false);
    assert.equal(slot1030.isBooked, true);
    assert.equal(slot1045.isBooked, false);
    assert.equal(slot1045.isReachable, true);
    // 10:30 is booked, so nextAvailableSlot skips to 10:45
    assert.equal(todayRes.nextAvailableSlot.startTime, '10:45');
    // Unbooked future slots: 10:00, 10:15, 10:45, 11:00, 11:15 = 5 free today; 3 reachable (10:45, 11:00, 11:15)
    assert.equal(todayRes.totalFreeSlotsToday, 5);
    assert.equal(todayRes.reachableSlotsCount, 3);

    // Future date ignores today's travel ETA
    const futureRes = generateDoctorSlotsForDate({
      doctor,
      schedules,
      overrides: [],
      activeAppointments: [],
      dateStr: '2026-12-08', // Tuesday
      nowParts: { dateStr: '2026-12-07', dayOfWeek: 1, nowMinutesOfDay: 10 * 60, isToday: true },
      etaMin: 120,
    });
    // No Tuesday rule -> closed
    assert.equal(futureRes.isClosed, true);

    const futureMonday = generateDoctorSlotsForDate({
      doctor,
      schedules,
      overrides: [],
      activeAppointments: [],
      dateStr: '2026-12-14', // Next Monday
      nowParts: { dateStr: '2026-12-07', dayOfWeek: 1, nowMinutesOfDay: 22 * 60, isToday: true },
      etaMin: 120,
    });
    assert.equal(futureMonday.isClosed, false);
    assert.equal(futureMonday.consultingStatus, 'OPENS_LATER');
    assert.equal(futureMonday.reachableSlotsCount, 8);
    assert.equal(futureMonday.nextAvailableSlot.startTime, '09:30');
  });

  it('detects CLOSING_SOON, CLOSED_TODAY after hours, and OPEN_24X7', () => {
    const doctor = { id: 'doc-1', bookingMode: 'TIME_SLOT', slotDurationMin: 15 };
    const schedules = [
      { dayOfWeek: 1, session: 'MORNING', startTime: '09:00', endTime: '12:00', slotDurationMin: 15, isActive: true },
    ];

    const closingSoon = generateDoctorSlotsForDate({
      doctor,
      schedules,
      overrides: [],
      activeAppointments: [],
      dateStr: '2026-12-07',
      nowParts: { dateStr: '2026-12-07', dayOfWeek: 1, nowMinutesOfDay: 11 * 60 + 40, isToday: true },
      etaMin: 0,
    });
    assert.equal(closingSoon.consultingStatus, 'CLOSING_SOON');

    const afterHours = generateDoctorSlotsForDate({
      doctor,
      schedules,
      overrides: [],
      activeAppointments: [],
      dateStr: '2026-12-07',
      nowParts: { dateStr: '2026-12-07', dayOfWeek: 1, nowMinutesOfDay: 13 * 60, isToday: true },
      etaMin: 0,
    });
    assert.equal(afterHours.consultingStatus, 'CLOSED_TODAY');

    const open247 = generateDoctorSlotsForDate({
      doctor: { ...doctor, is24x7: true },
      schedules: [],
      overrides: [],
      activeAppointments: [],
      dateStr: '2026-12-07',
      nowParts: { dateStr: '2026-12-07', dayOfWeek: 1, nowMinutesOfDay: 2 * 60, isToday: true },
      etaMin: 0,
    });
    assert.equal(open247.consultingStatus, 'OPEN_24X7');
    assert.equal(open247.todayHoursLabel, 'Open 24×7');
  });

  it('computes tokenSummary accurately for TOKEN_QUEUE and BOTH doctors', () => {
    const doctor = {
      id: 'doc-q',
      bookingMode: 'TOKEN_QUEUE',
      slotDurationMin: 10,
      currentServingToken: 4,
      delayMinutes: 15,
    };
    const schedules = [
      { dayOfWeek: 1, session: 'MORNING', startTime: '09:00', endTime: '13:00', slotDurationMin: 10, maxTokens: 30, isActive: true },
    ];
    const activeAppointments = [
      { appointmentDate: '2026-12-07', tokenNumber: 4, status: 'IN_CONSULTATION' },
      { appointmentDate: '2026-12-07', tokenNumber: 5, status: 'CHECKED_IN' },
      { appointmentDate: '2026-12-07', tokenNumber: 6, status: 'CONFIRMED' },
      { appointmentDate: '2026-12-07', tokenNumber: 7, status: 'CONFIRMED' },
    ];

    const res = generateDoctorSlotsForDate({
      doctor,
      schedules,
      overrides: [],
      activeAppointments,
      dateStr: '2026-12-07',
      nowParts: { dateStr: '2026-12-07', dayOfWeek: 1, nowMinutesOfDay: 10 * 60, isToday: true },
      etaMin: 10,
    });

    assert.ok(res.tokenSummary);
    assert.equal(res.tokenSummary.currentServingToken, 4);
    assert.equal(res.tokenSummary.waitingCount, 3);
    assert.equal(res.tokenSummary.nextTokenNumber, 8);
    assert.equal(res.tokenSummary.maxTokens, 30);
    assert.equal(res.tokenSummary.tokensRemaining, 23);
    assert.equal(res.tokenSummary.delayMinutes, 15);
    assert.equal(res.tokenSummary.estimatedWaitMin, 45);
    assert.equal(res.tokenSummary.estimatedCallTime, '10:45 AM');
  });

  it('validates multi-modal ETA peak/off-peak math and 26 MedSpecialty keywords', () => {
    assert.equal(MED_SPECIALTIES.length, 26);
    assert.ok(matchSpecialtiesFromQuery('severe ear pain').includes('ENT'));
    assert.ok(matchSpecialtiesFromQuery('blood test cbc').includes('DIAGNOSTIC_LAB'));

    // 09:30 IST (04:00 UTC) is peak hour; 13:30 IST (08:00 UTC) is off-peak
    const peakEta = computeMultiModalEta(5, 'Asia/Kolkata', new Date('2026-12-07T04:00:00Z'));
    const offPeakEta = computeMultiModalEta(5, 'Asia/Kolkata', new Date('2026-12-07T08:00:00Z'));

    assert.equal(peakEta.isPeakHour, true);
    assert.equal(offPeakEta.isPeakHour, false);
    assert.ok(peakEta.twoWheeler > offPeakEta.twoWheeler);
    assert.ok(peakEta.car > peakEta.twoWheeler);
    assert.equal(peakEta.walk, offPeakEta.walk);
    assert.equal(etaForTransport(peakEta, 'CAR'), peakEta.car);
  });
});
