
import mongoose from "mongoose";

import Doctor from "../models/Doctor.js";
import Appointment from "../models/Appointment.js";

import {
  getClinicToday,
  getClinicNow,
  parseClinicDate,
} from "../utils/clinicTime.js";

// Custom error helper

const createError = (message, status) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

// Format appointment response

const formatStaffAppointment = (appointment) => ({
  id: appointment._id,

  patientName:
    appointment.patientId?.name ||
    appointment.walkInName ||
    "Unknown Patient",

  patientPhone:
    appointment.patientId?.phone ||
    appointment.walkInPhone ||
    "",

  doctor: {
    id: appointment.doctorId?._id,

    name:
      appointment.doctorId?.userId?.name ||
      "Unknown Doctor",

    specialty:
      appointment.doctorId?.specialty || "",

    image:
      appointment.doctorId?.image || "",
  },

  dateKey: appointment.dateKey,
  startAt: appointment.startAt,
  endAt: appointment.endAt,
  source: appointment.source,
  status: appointment.status,
  tokenNumber: appointment.tokenNumber,
  checkedInAt: appointment.checkedInAt,

  consultationStartedAt:
    appointment.consultationStartedAt,

  completedAt: appointment.completedAt,
});

const populateDoctor = {
  path: "doctorId",
  select: "userId specialty image",
  populate: {
    path: "userId",
    select: "name",
  },
};

// ========================================
// GET STAFF APPOINTMENTS
// ========================================

export const getStaffAppointments = async (
  req,
  res,
  next
) => {
  try {
    const date =
      req.query.date || getClinicToday();

    const { doctorId } = req.query;

    if (!parseClinicDate(date)) {
      return res.status(400).json({
        success: false,
        message: "Invalid appointment date",
      });
    }

    const query = {
      dateKey: date,
    };

    if (doctorId && doctorId !== "all") {
      if (
        typeof doctorId !== "string" ||
        !/^[a-fA-F0-9]{24}$/.test(doctorId)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid doctor ID",
        });
      }

      query.doctorId = doctorId;
    }

    const appointments = await Appointment.find(query)
      .populate("patientId", "name phone")
      .populate(populateDoctor)
      .sort({ startAt: 1 })
      .lean();

    const doctors = await Doctor.find({})
      .populate("userId", "name")
      .sort({ specialty: 1 })
      .lean();

    const formattedDoctors = doctors
      .filter((doctor) => doctor.userId)
      .map((doctor) => ({
        id: doctor._id,
        name: doctor.userId.name,
        specialty: doctor.specialty,
        active: doctor.active,
      }));

    const stats = {
      total: appointments.length,
      booked: 0,
      waiting: 0,
      inConsultation: 0,
      completed: 0,
      cancelled: 0,
      noShow: 0,
      onlineBookings: 0,
      walkIns: 0,

      activeDoctors: doctors.filter(
        (doctor) => doctor.active
      ).length,
    };

    for (const appointment of appointments) {
      switch (appointment.status) {
        case "booked":
          stats.booked++;
          break;

        case "checked_in":
          stats.waiting++;
          break;

        case "in_consultation":
          stats.inConsultation++;
          break;

        case "completed":
          stats.completed++;
          break;

        case "cancelled":
          stats.cancelled++;
          break;

        case "no_show":
          stats.noShow++;
          break;

        default:
          break;
      }

      if (appointment.source === "online") {
        stats.onlineBookings++;
      }

      if (appointment.source === "walk_in") {
        stats.walkIns++;
      }
    }

    return res.status(200).json({
      success: true,
      date,
      stats,
      doctors: formattedDoctors,

      appointments: appointments.map(
        formatStaffAppointment
      ),
    });

  } catch (error) {
    next(error);
  }
};

// ========================================
// FIND EXISTING WALK-IN REQUEST
// ========================================

const findExistingWalkIn = async (
  requestKey,
  session = null
) => {
  if (!requestKey) {
    return null;
  }

  const query = Appointment.findOne({
    source: "walk_in",
    walkInRequestKey: requestKey,
  }).populate(populateDoctor);

  if (session) {
    query.session(session);
  }

  return query.exec();
};

// Ensure a reused key has the same patient details

const validateExistingRequest = (
  appointment,
  patientName,
  phone,
  doctorId
) => {
  const existingDoctorId =
    appointment.doctorId?._id ||
    appointment.doctorId;

  if (
    appointment.walkInName !== patientName ||
    appointment.walkInPhone !== phone ||
    String(existingDoctorId) !==
      String(doctorId).toLowerCase()
  ) {
    throw createError(
      "This registration key belongs to a different request. Review the existing registration before starting another.",
      409
    );
  }
};

// ========================================
// REGISTER WALK-IN PATIENT
// ========================================

export const registerWalkIn = async (
  req,
  res,
  next
) => {
  let session;

  let requestKey = null;
  let normalizedName;
  let normalizedPhone;
  let normalizedDoctorId;

  try {
    const {
      patientName,
      phone = "",
      doctorId,
      idempotencyKey,
    } = req.body || {};

    // Validate patient name

    if (
      typeof patientName !== "string" ||
      patientName.trim().length < 2 ||
      patientName.trim().length > 100
    ) {
      throw createError(
        "Enter a valid patient name",
        400
      );
    }

    // Validate phone number

    if (
      typeof phone !== "string" ||
      (
        phone.trim() &&
        !/^\+?[0-9]{10,15}$/.test(phone.trim())
      )
    ) {
      throw createError(
        "Enter a valid phone number",
        400
      );
    }

    // Validate doctor ID

    if (
      typeof doctorId !== "string" ||
      !/^[a-fA-F0-9]{24}$/.test(doctorId)
    ) {
      throw createError(
        "Invalid doctor ID",
        400
      );
    }

    // Validate optional registration key

    if (idempotencyKey !== undefined) {
      if (
        typeof idempotencyKey !== "string" ||
        !/^[a-zA-Z0-9_-]{16,64}$/.test(
          idempotencyKey
        )
      ) {
        throw createError(
          "Invalid registration key",
          400
        );
      }

      // Scope registration keys to staff accounts.

      requestKey =
        `${req.user._id}:${idempotencyKey}`;
    }

    normalizedName = patientName.trim();
    normalizedPhone = phone.trim();
    normalizedDoctorId = doctorId.toLowerCase();

    // Check whether this request already succeeded.

    const existingAppointment =
      await findExistingWalkIn(requestKey);

    if (existingAppointment) {
      validateExistingRequest(
        existingAppointment,
        normalizedName,
        normalizedPhone,
        normalizedDoctorId
      );

      return res.status(200).json({
        success: true,
        alreadyRegistered: true,
        message: "Walk-in patient already registered",
        appointment:
          formatStaffAppointment(existingAppointment),
      });
    }

    session = await mongoose.startSession();

    let registeredAppointment;
    let alreadyRegistered = false;

    await session.withTransaction(
      async () => {
        alreadyRegistered = false;

        // Recheck inside the transaction.

        const existing =
          await findExistingWalkIn(
            requestKey,
            session
          );

        if (existing) {
          validateExistingRequest(
            existing,
            normalizedName,
            normalizedPhone,
            normalizedDoctorId
          );

          alreadyRegistered = true;

          registeredAppointment =
            formatStaffAppointment(existing);

          return;
        }

        // Acquire doctor write lock.

        const doctor =
          await Doctor.findOneAndUpdate(
            {
              _id: normalizedDoctorId,
              active: true,
            },
            {
              $inc: { __v: 1 },
            },
            {
              new: true,
              session,
              timestamps: false,
            }
          );

        if (!doctor) {
          throw createError(
            "Doctor is not available",
            404
          );
        }

        await doctor.populate({
          path: "userId",
          select: "name",
          options: { session },
        });

        if (!doctor.userId) {
          throw createError(
            "Doctor profile is unavailable",
            404
          );
        }

        const consultationMinutes =
          doctor.consultationMinutes;

        if (
          !Number.isInteger(consultationMinutes) ||
          consultationMinutes < 10 ||
          consultationMinutes > 120
        ) {
          throw createError(
            "Invalid doctor consultation duration",
            409
          );
        }

        const now = getClinicNow();
        const dateKey = now.toISODate();
        const day = now.weekday % 7;

        if (
          (doctor.blockedDates || []).includes(
            dateKey
          )
        ) {
          throw createError(
            "The selected doctor is unavailable today",
            409
          );
        }

        const todaySessions = (
          doctor.weeklyAvailability || []
        ).filter(
          (schedule) => schedule.day === day
        );

        if (todaySessions.length === 0) {
          throw createError(
            "The selected doctor is not consulting today",
            409
          );
        }

        const currentTime =
          now.toFormat("HH:mm");

        const hasRemainingSession =
          todaySessions.some(
            (schedule) =>
              schedule.end > currentTime
          );

        if (!hasRemainingSession) {
          throw createError(
            "The doctor's consultation hours have ended for today",
            409
          );
        }

        // Create walk-in appointment.

        const appointment = new Appointment({
          patientId: null,
          walkInName: normalizedName,
          walkInPhone: normalizedPhone,
          doctorId: doctor._id,

          ...(requestKey
            ? { walkInRequestKey: requestKey }
            : {}),

          dateKey,

          startAt: now.toJSDate(),

          endAt: now
            .plus({
              minutes: consultationMinutes,
            })
            .toJSDate(),

          source: "walk_in",
          status: "booked",
          slotReserved: false,
          tokenNumber: null,
        });

        await appointment.save({ session });

        registeredAppointment = {
          id: appointment._id,
          patientName: appointment.walkInName,
          patientPhone: appointment.walkInPhone,

          doctor: {
            id: doctor._id,
            name: doctor.userId.name,
            specialty: doctor.specialty,
            image: doctor.image,
          },

          dateKey: appointment.dateKey,
          startAt: appointment.startAt,
          endAt: appointment.endAt,
          source: appointment.source,
          status: appointment.status,
          tokenNumber: appointment.tokenNumber,
          checkedInAt: appointment.checkedInAt,
          consultationStartedAt:
            appointment.consultationStartedAt,
          completedAt: appointment.completedAt,
        };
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

    return res
      .status(alreadyRegistered ? 200 : 201)
      .json({
        success: true,
        alreadyRegistered,

        message: alreadyRegistered
          ? "Walk-in patient already registered"
          : "Walk-in patient registered successfully",

        appointment: registeredAppointment,
      });

  } catch (error) {
    // Application validation errors

    if (error.status) {
      return res.status(error.status).json({
        success: false,
        message: error.message,
      });
    }

    const unknownCommit =
      error.hasErrorLabel?.(
        "UnknownTransactionCommitResult"
      );

    const transientConflict =
      error.hasErrorLabel?.(
        "TransientTransactionError"
      );

    // Recover existing record after a concurrent
    // duplicate request or uncertain commit.

    if (
      requestKey &&
      (
        error.code === 11000 ||
        unknownCommit ||
        transientConflict
      )
    ) {
      try {
        const existing =
          await findExistingWalkIn(requestKey);

        if (existing) {
          validateExistingRequest(
            existing,
            normalizedName,
            normalizedPhone,
            normalizedDoctorId
          );

          return res.status(200).json({
            success: true,
            alreadyRegistered: true,
            message: "Walk-in patient already registered",

            appointment:
              formatStaffAppointment(existing),
          });
        }
      } catch (lookupError) {
        if (lookupError.status) {
          return res
            .status(lookupError.status)
            .json({
              success: false,
              message: lookupError.message,
            });
        }

        return res.status(503).json({
          success: false,
          message:
            "Registration could not be confirmed. Retry using the same registration key.",
        });
      }
    }

    if (unknownCommit) {
      return res.status(503).json({
        success: false,
        message:
          "Unable to confirm registration. Check appointment records before starting another registration.",
      });
    }

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message:
          "A conflicting appointment record exists. Please review the appointment list.",
      });
    }

    if (transientConflict) {
      return res.status(409).json({
        success: false,
        message:
          "Another clinic update is being processed. Please try again.",
      });
    }

    next(error);

  } finally {
    if (session) {
      await session.endSession();
    }
  }
};
