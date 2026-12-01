
import mongoose from "mongoose";

import Appointment from "../models/Appointment.js";
import Doctor from "../models/Doctor.js";
import User from "../models/User.js";

import {
  generateDoctorSlots,
} from "../services/slotService.js";

import {
  getClinicNow,
  getClinicDateKey,
  parseClinicDate,
} from "../utils/clinicTime.js";

// ========================================
// CUSTOM ERROR HELPER
// ========================================

const createError = (message, status) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

// ========================================
// FORMAT APPOINTMENT RESPONSE
// ========================================

const formatAppointment = (appointment) => ({
  id: appointment._id,

  doctor: {
    id: appointment.doctorId?._id,
    name: appointment.doctorId?.userId?.name,
    specialty: appointment.doctorId?.specialty,
    qualification: appointment.doctorId?.qualification,
    image: appointment.doctorId?.image,
    consultationMinutes:
      appointment.doctorId?.consultationMinutes,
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
  cancelledAt: appointment.cancelledAt,
  createdAt: appointment.createdAt,
});

// ========================================
// POPULATE DOCTOR INFORMATION
// ========================================

const populateDoctor = {
  path: "doctorId",

  select:
    "userId specialty qualification image consultationMinutes",

  populate: {
    path: "userId",
    select: "name",
  },
};

// ========================================
// BOOK APPOINTMENT
// ========================================

export const bookAppointment = async (
  req,
  res,
  next
) => {
  let session;

  try {
    const { doctorId, startAt } = req.body || {};

    // Validate doctor ID

    if (!mongoose.isValidObjectId(doctorId)) {
      throw createError(
        "Invalid doctor ID",
        400
      );
    }

    // Validate UTC appointment time

    if (
      typeof startAt !== "string" ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(startAt)
    ) {
      throw createError(
        "Provide a valid UTC appointment time",
        400
      );
    }

    const selectedStart = new Date(startAt);

    if (Number.isNaN(selectedStart.getTime())) {
      throw createError(
        "Invalid appointment time",
        400
      );
    }

    const dateKey = getClinicDateKey(
      selectedStart
    );

    const selectedDate = parseClinicDate(
      dateKey
    );

    if (!selectedDate) {
      throw createError(
        "Invalid appointment date",
        400
      );
    }

    // Start MongoDB session

    session = await mongoose.startSession();

    let bookedAppointment;

    // Execute booking inside a transaction

    await session.withTransaction(
      async () => {
        const now = getClinicNow();

        // Prevent past appointments

        if (
          selectedStart.getTime() <=
          now.toMillis()
        ) {
          throw createError(
            "Cannot book a past appointment",
            400
          );
        }

        // Enforce 30-day booking limit

        if (
          selectedDate >
          now.startOf("day").plus({
            days: 30,
          })
        ) {
          throw createError(
            "Appointments can be booked up to 30 days in advance",
            400
          );
        }

        // Lock patient document.
        // Serializes concurrent booking requests
        // made by the same patient.

        const patient =
          await User.findOneAndUpdate(
            {
              _id: req.user._id,
              role: "patient",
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

        if (!patient) {
          throw createError(
            "Patient account not found",
            404
          );
        }

        // Lock doctor document.
        // Coordinates booking and schedule updates.

        const doctor =
          await Doctor.findOneAndUpdate(
            {
              _id: doctorId,
              active: true,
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
            "Doctor not found",
            404
          );
        }

        // ====================================
        // CHECK BLOCKED DATE
        // ====================================

        if (
          (doctor.blockedDates || []).includes(
            dateKey
          )
        ) {
          throw createError(
            "The doctor is unavailable on this date. Please select another date.",
            409
          );
        }

        // Generate slots using transaction session

        const slots =
          await generateDoctorSlots(
            doctor,
            dateKey,
            session
          );

        const selectedSlot = slots.find(
          (slot) =>
            new Date(slot.startAt).getTime() ===
            selectedStart.getTime()
        );

        // ====================================
        // HANDLE SCHEDULE CHANGE CONFLICT
        // ====================================

        if (!selectedSlot) {
          throw createError(
            "This appointment slot is not available in the doctor's current schedule. Please refresh and select another slot.",
            409
          );
        }

        // Check whether the slot is available

        if (!selectedSlot.available) {
          throw createError(
            "This slot is no longer available. Please select another slot.",
            409
          );
        }

        const selectedEnd = new Date(
          selectedSlot.endAt
        );

        // Check overlapping patient appointments

        const existingAppointment =
          await Appointment.findOne({
            patientId: req.user._id,

            status: {
              $in: [
                "booked",
                "checked_in",
                "in_consultation",
              ],
            },

            startAt: {
              $lt: selectedEnd,
            },

            endAt: {
              $gt: selectedStart,
            },

          }).session(session);

        if (existingAppointment) {
          throw createError(
            "You already have an appointment during this time.",
            409
          );
        }

        // Additional doctor overlap protection

        const existingDoctorAppointment =
          await Appointment.findOne({
            doctorId: doctor._id,

            slotReserved: true,

            startAt: {
              $lt: selectedEnd,
            },

            endAt: {
              $gt: selectedStart,
            },

          }).session(session);

        if (existingDoctorAppointment) {
          throw createError(
            "This appointment slot has already been reserved.",
            409
          );
        }

        // Recheck time before saving

        if (
          selectedStart.getTime() <=
          Date.now()
        ) {
          throw createError(
            "This appointment time has already passed.",
            409
          );
        }

        // Create appointment inside transaction

        const appointment = new Appointment({
          patientId: req.user._id,
          doctorId: doctor._id,
          dateKey,
          startAt: selectedStart,
          endAt: selectedEnd,
          source: "online",
          status: "booked",
          slotReserved: true,
          tokenNumber: null,
        });

        await appointment.save({
          session,
        });

        // Populate within transaction

        await appointment.populate(
          populateDoctor
        );

        bookedAppointment =
          formatAppointment(appointment);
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

    // Respond only after successful commit

    return res.status(201).json({
      success: true,

      message:
        "Appointment booked successfully",

      appointment: bookedAppointment,
    });

  } catch (error) {
    // Duplicate slot protection

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,

        message:
          "This appointment slot has already been reserved.",
      });
    }

    // Application validation errors

    if (error.status) {
      return res.status(error.status).json({
        success: false,
        message: error.message,
      });
    }

    // Unknown transaction commit result

    if (
      error.hasErrorLabel?.(
        "UnknownTransactionCommitResult"
      )
    ) {
      return res.status(503).json({
        success: false,

        message:
          "Unable to confirm booking status. Please check My Appointments before trying again.",
      });
    }

    // Transaction conflict handling

    if (
      error.hasErrorLabel?.(
        "TransientTransactionError"
      )
    ) {
      return res.status(409).json({
        success: false,

        message:
          "Another booking is being processed. Please refresh the available slots and try again.",
      });
    }

    next(error);

  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

// ========================================
// GET PATIENT APPOINTMENTS
// ========================================

export const getMyAppointments = async (
  req,
  res,
  next
) => {
  try {
    const appointments =
      await Appointment.find({
        patientId: req.user._id,
      })
        .populate(populateDoctor)
        .sort({
          startAt: -1,
        });

    return res.status(200).json({
      success: true,

      count: appointments.length,

      appointments: appointments.map(
        formatAppointment
      ),
    });

  } catch (error) {
    next(error);
  }
};

// ========================================
// CANCEL APPOINTMENT
// ========================================

export const cancelAppointment = async (
  req,
  res,
  next
) => {
  try {
    const { id } = req.params;

    // Validate appointment ID

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid appointment ID",
      });
    }

    // Verify appointment ownership

    const existingAppointment =
      await Appointment.findOne({
        _id: id,
        patientId: req.user._id,
      });

    if (!existingAppointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found",
      });
    }

    // Only booked appointments can be cancelled

    if (
      existingAppointment.status !== "booked"
    ) {
      return res.status(409).json({
        success: false,

        message:
          "Only booked appointments can be cancelled",
      });
    }

    // Prevent cancellation of past appointments

    if (
      existingAppointment.startAt.getTime() <=
      Date.now()
    ) {
      return res.status(409).json({
        success: false,

        message:
          "Past appointments cannot be cancelled",
      });
    }

    // Atomic cancellation and slot release

    const appointment =
      await Appointment.findOneAndUpdate(
        {
          _id: id,

          patientId: req.user._id,

          status: "booked",

          startAt: {
            $gt: new Date(),
          },
        },
        {
          $set: {
            status: "cancelled",
            slotReserved: false,
            cancelledAt: new Date(),
          },
        },
        {
          new: true,
          runValidators: true,
        }
      ).populate(populateDoctor);

    if (!appointment) {
      return res.status(409).json({
        success: false,

        message:
          "Appointment status has changed. Please refresh.",
      });
    }

    return res.status(200).json({
      success: true,

      message:
        "Appointment cancelled successfully",

      appointment:
        formatAppointment(appointment),
    });

  } catch (error) {
    next(error);
  }
};
