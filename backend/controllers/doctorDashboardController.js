
import mongoose from "mongoose";

import Doctor from "../models/Doctor.js";
import Appointment from "../models/Appointment.js";

import {
  getClinicToday,
  parseClinicDate,
  createClinicDateTime,
} from "../utils/clinicTime.js";

// ========================================
// CUSTOM ERROR HELPER
// ========================================

const createError = (
  message,
  status,
  details = {}
) => {
  const error = new Error(message);

  error.status = status;
  error.details = details;

  return error;
};

// ========================================
// FORMAT AVAILABILITY RESPONSE
// ========================================

const formatAvailability = (doctor) => ({
  doctorId: doctor._id,

  consultationMinutes:
    doctor.consultationMinutes,

  weeklyAvailability:
    doctor.weeklyAvailability,

  blockedDates: doctor.blockedDates,

  active: doctor.active,
});

// ========================================
// GET DOCTOR APPOINTMENTS
// ========================================

export const getDoctorAppointments = async (
  req,
  res,
  next
) => {
  try {
    const date =
      req.query.date || getClinicToday();

    // Validate appointment date

    if (!parseClinicDate(date)) {
      return res.status(400).json({
        success: false,
        message: "Invalid appointment date",
      });
    }

    // Find logged-in doctor's profile

    const doctor = await Doctor.findOne({
      userId: req.user._id,
    });

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor profile not found",
      });
    }

    // Fetch doctor's appointments

    const appointments =
      await Appointment.find({
        doctorId: doctor._id,
        dateKey: date,
      })
        .populate(
          "patientId",
          "name phone"
        )
        .sort({
          startAt: 1,
        });

    // Calculate appointment statistics

    const stats = {
      total: appointments.length,

      booked: appointments.filter(
        (a) => a.status === "booked"
      ).length,

      waiting: appointments.filter(
        (a) => a.status === "checked_in"
      ).length,

      inConsultation: appointments.filter(
        (a) =>
          a.status === "in_consultation"
      ).length,

      completed: appointments.filter(
        (a) => a.status === "completed"
      ).length,

      cancelled: appointments.filter(
        (a) => a.status === "cancelled"
      ).length,

      noShow: appointments.filter(
        (a) => a.status === "no_show"
      ).length,
    };

    // Format appointment response

    const formattedAppointments =
      appointments.map((appointment) => ({
        id: appointment._id,

        patientName:
          appointment.patientId?.name ||
          appointment.walkInName ||
          "Unknown Patient",

        patientPhone:
          appointment.patientId?.phone ||
          appointment.walkInPhone ||
          "",

        dateKey: appointment.dateKey,

        startAt: appointment.startAt,

        endAt: appointment.endAt,

        source: appointment.source,

        status: appointment.status,

        tokenNumber:
          appointment.tokenNumber,

        checkedInAt:
          appointment.checkedInAt,

        consultationStartedAt:
          appointment.consultationStartedAt,

        completedAt:
          appointment.completedAt,
      }));

    return res.status(200).json({
      success: true,

      date,

      doctor: {
        id: doctor._id,

        name: req.user.name,

        specialty: doctor.specialty,

        qualification:
          doctor.qualification,

        consultationMinutes:
          doctor.consultationMinutes,

        image: doctor.image,
      },

      stats,

      appointments:
        formattedAppointments,
    });

  } catch (error) {
    next(error);
  }
};

// ========================================
// GET DOCTOR AVAILABILITY
// ========================================

export const getDoctorAvailability = async (
  req,
  res,
  next
) => {
  try {
    const doctor = await Doctor.findOne({
      userId: req.user._id,
    });

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor profile not found",
      });
    }

    return res.status(200).json({
      success: true,

      availability:
        formatAvailability(doctor),
    });

  } catch (error) {
    next(error);
  }
};

// ========================================
// UPDATE DOCTOR AVAILABILITY
// ========================================

export const updateDoctorAvailability =
  async (req, res, next) => {
    let session;

    try {
      const {
        weeklyAvailability,
        blockedDates,
      } = req.body || {};

      // Validate request data

      if (
        !Array.isArray(weeklyAvailability) ||
        !Array.isArray(blockedDates)
      ) {
        throw createError(
          "Invalid availability data",
          400
        );
      }

      const timePattern =
        /^([01]\d|2[0-3]):[0-5]\d$/;

      const toMinutes = (time) => {
        const [hours, minutes] =
          time.split(":").map(Number);

        return hours * 60 + minutes;
      };

      // ========================================
      // VALIDATE WEEKLY SESSIONS
      // ========================================

      for (
        const schedule of weeklyAvailability
      ) {
        if (
          !schedule ||
          !Number.isInteger(schedule.day) ||
          schedule.day < 0 ||
          schedule.day > 6 ||
          typeof schedule.start !== "string" ||
          typeof schedule.end !== "string" ||
          !timePattern.test(schedule.start) ||
          !timePattern.test(schedule.end) ||
          schedule.start >= schedule.end
        ) {
          throw createError(
            "Invalid consultation session",
            400
          );
        }
      }

      // Normalize weekly schedule

      const normalizedAvailability =
        weeklyAvailability
          .map((schedule) => ({
            day: schedule.day,
            start: schedule.start,
            end: schedule.end,
          }))
          .sort(
            (a, b) =>
              a.day - b.day ||
              a.start.localeCompare(b.start)
          );

      // ========================================
      // PREVENT OVERLAPPING SESSIONS
      // ========================================

      for (let day = 0; day <= 6; day++) {
        const schedules =
          normalizedAvailability.filter(
            (schedule) =>
              schedule.day === day
          );

        for (
          let i = 1;
          i < schedules.length;
          i++
        ) {
          if (
            schedules[i].start <
            schedules[i - 1].end
          ) {
            throw createError(
              "Consultation sessions cannot overlap",
              400
            );
          }
        }
      }

      // ========================================
      // VALIDATE BLOCKED DATES
      // ========================================

      for (const date of blockedDates) {
        if (!parseClinicDate(date)) {
          throw createError(
            "Invalid blocked date",
            400
          );
        }
      }

      const uniqueBlockedDates = [
        ...new Set(blockedDates),
      ].sort();

      const blockedDateSet = new Set(
        uniqueBlockedDates
      );

      // ========================================
      // START MONGODB TRANSACTION
      // ========================================

      session = await mongoose.startSession();

      let updatedAvailability;

      await session.withTransaction(
        async () => {

          // Acquire doctor write lock.
          // Uses the same document as the
          // appointment booking transaction.

          const doctor =
            await Doctor.findOneAndUpdate(
              {
                userId: req.user._id,
              },
              {
                $inc: {
                  __v: 1,
                },
              },
              {
                new: true,
                session,
                timestamps: false,
              }
            );

          if (!doctor) {
            throw createError(
              "Doctor profile not found",
              404
            );
          }

          const consultationMinutes =
            doctor.consultationMinutes;

          if (
            !Number.isInteger(
              consultationMinutes
            ) ||
            consultationMinutes < 10 ||
            consultationMinutes > 120
          ) {
            throw createError(
              "Invalid doctor consultation duration",
              409
            );
          }

          // Ensure each session can accommodate
          // at least one consultation.

          for (
            const schedule of normalizedAvailability
          ) {
            const duration =
              toMinutes(schedule.end) -
              toMinutes(schedule.start);

            if (
              duration < consultationMinutes
            ) {
              throw createError(
                "Session must accommodate at least one consultation",
                400
              );
            }
          }

          // ========================================
          // CHECK EXISTING APPOINTMENTS
          // ========================================

          const existingAppointments =
            await Appointment.find({
              doctorId: doctor._id,

              dateKey: {
                $gte: getClinicToday(),
              },

              status: {
                $in: [
                  "booked",
                  "checked_in",
                  "in_consultation",
                ],
              },
            })
              .select(
                "dateKey startAt endAt status source"
              )
              .session(session)
              .lean();

          // ========================================
          // DETECT SCHEDULE CONFLICTS
          // ========================================

          const affectedAppointments =
            existingAppointments.filter(
              (appointment) => {

                // Cannot block a date containing
                // active appointments.

                if (
                  blockedDateSet.has(
                    appointment.dateKey
                  )
                ) {
                  return true;
                }

                // Walk-in patients do not reserve
                // a fixed appointment slot.

                if (
                  appointment.source ===
                  "walk_in"
                ) {
                  return false;
                }

                const appointmentDate =
                  parseClinicDate(
                    appointment.dateKey
                  );

                if (!appointmentDate) {
                  return true;
                }

                const day =
                  appointmentDate.weekday % 7;

                const appointmentStart =
                  appointment.startAt.getTime();

                const appointmentEnd =
                  appointment.endAt.getTime();

                const slotDuration =
                  consultationMinutes *
                  60 *
                  1000;

                // Verify that the existing booking
                // still matches a valid slot.

                const validSession =
                  normalizedAvailability.some(
                    (schedule) => {
                      if (
                        schedule.day !== day
                      ) {
                        return false;
                      }

                      const sessionStart =
                        createClinicDateTime(
                          appointment.dateKey,
                          schedule.start
                        );

                      const sessionEnd =
                        createClinicDateTime(
                          appointment.dateKey,
                          schedule.end
                        );

                      if (
                        !sessionStart?.isValid ||
                        !sessionEnd?.isValid
                      ) {
                        return false;
                      }

                      const startMillis =
                        sessionStart.toMillis();

                      const endMillis =
                        sessionEnd.toMillis();

                      return (
                        appointmentStart >=
                          startMillis &&

                        appointmentEnd <=
                          endMillis &&

                        appointmentEnd -
                          appointmentStart ===
                          slotDuration &&

                        (
                          appointmentStart -
                          startMillis
                        ) %
                          slotDuration ===
                          0
                      );
                    }
                  );

                return !validSession;
              }
            );

          // Reject conflicting changes.
          // Transaction will be rolled back.

          if (
            affectedAppointments.length > 0
          ) {
            throw createError(
              "Schedule change conflicts with existing appointments. Review these appointments before updating availability.",
              409,
              {
                affectedAppointments,
              }
            );
          }

          // ========================================
          // SAVE UPDATED AVAILABILITY
          // ========================================

          doctor.weeklyAvailability =
            normalizedAvailability;

          doctor.blockedDates =
            uniqueBlockedDates;

          await doctor.save({
            session,
          });

          updatedAvailability =
            formatAvailability(doctor);
        },

        {
          readConcern: {
            level: "snapshot",
          },

          writeConcern: {
            w: "majority",
          },

          readPreference: "primary",
        }
      );

      // Respond after successful commit

      return res.status(200).json({
        success: true,

        message:
          "Availability updated successfully",

        availability:
          updatedAvailability,
      });

    } catch (error) {

      // Application validation errors

      if (error.status) {
        return res.status(error.status).json({
          success: false,

          message: error.message,

          ...(error.details || {}),
        });
      }

      // Concurrent transaction conflict

      if (
        error.hasErrorLabel?.(
          "TransientTransactionError"
        ) ||
        error.name === "VersionError"
      ) {
        return res.status(409).json({
          success: false,

          message:
            "Another schedule or booking update is being processed. Please refresh and try again.",
        });
      }

      // Uncertain transaction commit result

      if (
        error.hasErrorLabel?.(
          "UnknownTransactionCommitResult"
        )
      ) {
        return res.status(503).json({
          success: false,

          message:
            "Unable to confirm availability update. Please refresh your schedule before trying again.",
        });
      }

      next(error);

    } finally {
      if (session) {
        await session.endSession();
      }
    }
  };
