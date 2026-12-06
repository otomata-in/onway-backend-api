const cron = require('node-cron');
const prisma = require('../config/prisma');
const redisClient = require('../config/redis');
const { notify } = require('../modules/notifications/notifications.service');
const {
  DEFAULT_TIMEZONE,
  getLocalDateParts,
  parseTimeToMinutes,
} = require('../modules/med/med.slotEngine');

const REMINDER_WINDOW_MIN = 30;
const REMINDER_WINDOW_MAX = 65;

/**
 * Sends reminder notifications for upcoming today's appointments (~30-65 mins out)
 * and expires stale Blood SOS requests. Deduplicates via Redis + Notification check.
 */
async function processMedReminders() {
  const nowParts = getLocalDateParts(DEFAULT_TIMEZONE);
  const { dateStr, nowMinutesOfDay } = nowParts;

  // 1. Appointment reminders for today in IST
  const upcomingAppointments = await prisma.clinicAppointment.findMany({
    where: {
      appointmentDate: dateStr,
      status: { in: ['PENDING', 'CONFIRMED'] },
      userId: { not: null },
    },
    include: {
      doctor: { select: { name: true } },
      facility: { select: { name: true, timezone: true } },
    },
  });

  for (const appt of upcomingAppointments) {
    const tz = appt.facility?.timezone || DEFAULT_TIMEZONE;
    const localNow = tz === DEFAULT_TIMEZONE ? nowParts : getLocalDateParts(tz);
    if (localNow.dateStr !== appt.appointmentDate) continue;

    const slotStartMin = parseTimeToMinutes(appt.slotStartTime);
    if (slotStartMin === null) continue;

    const minsUntilSlot = slotStartMin - localNow.nowMinutesOfDay;
    if (minsUntilSlot < REMINDER_WINDOW_MIN || minsUntilSlot > REMINDER_WINDOW_MAX) {
      continue;
    }

    const cacheKey = `med:reminded:${appt.id}`;
    try {
      const alreadyReminded = await redisClient.get(cacheKey);
      if (alreadyReminded) continue;
    } catch (_err) {
      // Fall through to DB duplicate check
    }

    const actionUrl = `/med/appointments/${appt.id}`;
    const existingNotif = await prisma.notification.findFirst({
      where: {
        userId: appt.userId,
        type: 'MED_APPOINTMENT_REMINDER',
        actionUrl,
      },
      select: { id: true },
    });
    if (existingNotif) {
      try {
        await redisClient.set(cacheKey, '1', 'EX', 86400);
      } catch (_err) {}
      continue;
    }

    await notify({
      userId: appt.userId,
      type: 'MED_APPOINTMENT_REMINDER',
      title: 'Upcoming Clinic Visit',
      body: `Reminder: ${appt.bookingCode} with ${appt.doctor.name} at ${appt.facility.name} is at ${appt.slotStartTime} (~${minsUntilSlot} mins from now).`,
      actionUrl,
    });

    try {
      await redisClient.set(cacheKey, '1', 'EX', 86400);
    } catch (_err) {}
  }

  // 2. Auto-deactivate expired Blood SOS requests
  await prisma.bloodSosRequest.updateMany({
    where: {
      isActive: true,
      expiresAt: { lt: new Date() },
    },
    data: { isActive: false },
  });
}

function startMedReminderCron() {
  // Run every 5 minutes
  const task = cron.schedule('*/5 * * * *', async () => {
    try {
      await processMedReminders();
    } catch (err) {
      console.error('Error in medReminders cron job:', err);
    }
  });

  console.log('🩺 Teritory Med Reminder Cron initialized.');
  return task;
}

module.exports = { startMedReminderCron, processMedReminders };
