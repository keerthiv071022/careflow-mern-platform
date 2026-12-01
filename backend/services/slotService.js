
import Appointment from "../models/Appointment.js";

import {
  getClinicNow,
  parseClinicDate,
  createClinicDateTime,
} from "../utils/clinicTime.js";

// ========================================
// GENERATE DOCTOR APPOINTMENT SLOTS
// ========================================

export const generateDoctorSlots = async (
  doctor,
  dateKey,
  session = null
) => {
  const date = parseClinicDate(dateKey);

  // Validate appointment date

  if (!date) {
    const error = new Error(
      "Invalid appointment date"
    );

    error.status = 400;

    throw error;
  }

  const now = getClinicNow();

  // Prevent past dates

  if (date < now.startOf("day")) {
    return [];
  }

  // Validate active doctor

  if (!doctor || !doctor.active) {
    return [];
  }

  // Validate consultation duration

  const consultationMinutes =
    doctor.consultationMinutes;

  if (
    !Number.isInteger(consultationMinutes) ||
    consultationMinutes < 10 ||
    consultationMinutes > 120
  ) {
    throw new Error(
      "Invalid doctor consultation duration"
    );
  }

  // Check blocked dates

  const blockedDates =
    doctor.blockedDates || [];

  if (blockedDates.includes(dateKey)) {
    return [];
  }

  // Luxon: Monday = 1, Sunday = 7
  // CareFlow: Sunday = 0

  const day = date.weekday % 7;

  // Get doctor's weekly schedule

  const schedules = (
    doctor.weeklyAvailability || []
  )
    .filter((item) => item.day === day)
    .sort((a, b) =>
      a.start.localeCompare(b.start)
    );

  if (schedules.length === 0) {
    return [];
  }

  // ========================================
  // FIND RESERVED APPOINTMENTS
  // ========================================

  const appointmentQuery =
    Appointment.find({
      doctorId: doctor._id,

      slotReserved: true,

      startAt: {
        $lt: date
          .plus({ days: 1 })
          .toJSDate(),
      },

      endAt: {
        $gt: date.toJSDate(),
      },
    })
      .select("startAt endAt")
      .lean();

  // Use the same transaction session
  // when called during appointment booking.

  if (session) {
    appointmentQuery.session(session);
  }

  const appointments =
    await appointmentQuery.exec();

  // Store unique slots

  const slots = new Map();

  // ========================================
  // GENERATE SLOTS FOR EACH SESSION
  // ========================================

  for (const schedule of schedules) {
    let current = createClinicDateTime(
      dateKey,
      schedule.start
    );

    const closingTime =
      createClinicDateTime(
        dateKey,
        schedule.end
      );

    // Ignore invalid schedules

    if (
      !current?.isValid ||
      !closingTime?.isValid ||
      closingTime.toMillis() <=
        current.toMillis()
    ) {
      continue;
    }

    // Generate fixed-duration slots

    while (
      current
        .plus({
          minutes: consultationMinutes,
        })
        .toMillis() <= closingTime.toMillis()
    ) {
      const slotEnd = current.plus({
        minutes: consultationMinutes,
      });

      const startAt = current.toJSDate();

      const endAt = slotEnd.toJSDate();

      // Check overlapping reserved appointments

      const isBooked = appointments.some(
        (appointment) =>
          appointment.startAt < endAt &&
          appointment.endAt > startAt
      );

      // Prevent booking past slots

      const isPast =
        current.toMillis() <= now.toMillis();

      // Determine slot status

      let status = "available";

      if (isPast) {
        status = "past";
      } else if (isBooked) {
        status = "booked";
      }

      // Format slot response

      const slot = {
        startAt: current.toUTC().toISO(),

        endAt: slotEnd.toUTC().toISO(),

        label: current.toFormat("hh:mm a"),

        period:
          current.hour < 12
            ? "morning"
            : "afternoon",

        available: !isBooked && !isPast,

        status,
      };

      // Prevent duplicate slot entries

      slots.set(slot.startAt, slot);

      // Move to next appointment slot

      current = slotEnd;
    }
  }

  // Return slots in chronological order

  return [...slots.values()].sort(
    (a, b) =>
      new Date(a.startAt).getTime() -
      new Date(b.startAt).getTime()
  );
};
