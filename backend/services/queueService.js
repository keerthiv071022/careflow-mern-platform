
import mongoose from "mongoose";

import Appointment from "../models/Appointment.js";
import QueueCounter from "../models/QueueCounter.js";
import QueueState from "../models/QueueState.js";

import { getClinicToday } from "../utils/clinicTime.js";

const createError = (message, status) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

// Transaction helper

const runTransaction = async (callback) => {
  const session = await mongoose.startSession();

  try {
    let result;

    await session.withTransaction(async () => {
      result = await callback(session);
    });

    return result;
  } finally {
    await session.endSession();
  }
};

// Check in patient and generate token

export const checkInPatient = async (appointmentId) => {
  return runTransaction(async (session) => {
    const appointment = await Appointment.findById(
      appointmentId
    ).session(session);

    if (!appointment) {
      throw createError("Appointment not found", 404);
    }

    if (appointment.dateKey !== getClinicToday()) {
      throw createError(
        "Check-in is allowed only on the appointment date",
        409
      );
    }

    if (
      ["checked_in", "in_consultation", "completed"].includes(
        appointment.status
      ) &&
      appointment.tokenNumber != null
    ) {
      return {
        appointment,
        alreadyCheckedIn: true,
      };
    }

    if (appointment.status !== "booked") {
      throw createError(
        "This appointment cannot be checked in",
        409
      );
    }

    const queueKey = {
      doctorId: appointment.doctorId,
      dateKey: appointment.dateKey,
    };

    const counter = await QueueCounter.findOneAndUpdate(
      queueKey,
      {
        $inc: {
          lastIssuedToken: 1,
        },
      },
      {
        new: true,
        upsert: true,
        session,
        setDefaultsOnInsert: false,
      }
    );

    await QueueState.findOneAndUpdate(
      queueKey,
      {
        $setOnInsert: {
          currentServingToken: null,
          activeAppointmentId: null,
        },
      },
      {
        upsert: true,
        new: true,
        session,
      }
    );

    appointment.status = "checked_in";
    appointment.tokenNumber = counter.lastIssuedToken;
    appointment.checkedInAt = new Date();

    await appointment.save({ session });

    return {
      appointment,
      alreadyCheckedIn: false,
    };
  });
};

// Start next waiting patient

export const startNextPatient = async (
  doctorId,
  dateKey
) => {
  if (dateKey !== getClinicToday()) {
    throw createError(
      "Consultations can only be started for today's queue",
      409
    );
  }

  return runTransaction(async (session) => {
    const queueKey = {
      doctorId,
      dateKey,
    };

    const queueState = await QueueState.findOneAndUpdate(
      queueKey,
      {
        $setOnInsert: {
          currentServingToken: null,
          activeAppointmentId: null,
        },
      },
      {
        new: true,
        upsert: true,
        session,
      }
    );

    if (queueState.activeAppointmentId) {
      throw createError(
        "Complete the current consultation before starting the next patient",
        409
      );
    }

    const existingConsultation = await Appointment.findOne({
      ...queueKey,
      status: "in_consultation",
    }).session(session);

    if (existingConsultation) {
      throw createError(
        "A consultation is already in progress",
        409
      );
    }

    // Select the lowest waiting token

    const nextPatient = await Appointment.findOne({
      ...queueKey,
      status: "checked_in",
      tokenNumber: { $type: "number" },
    })
      .sort({ tokenNumber: 1 })
      .session(session);

    if (!nextPatient) {
      throw createError(
        "There are no waiting patients in the queue",
        409
      );
    }

    nextPatient.status = "in_consultation";
    nextPatient.consultationStartedAt = new Date();

    await nextPatient.save({ session });

    queueState.currentServingToken =
      nextPatient.tokenNumber;

    queueState.activeAppointmentId =
      nextPatient._id;

    await queueState.save({ session });

    return nextPatient;
  });
};

// Complete current consultation

export const completeConsultation = async (
  appointmentId,
  authorizedDoctorId = null
) => {
  return runTransaction(async (session) => {
    const appointment = await Appointment.findById(
      appointmentId
    ).session(session);

    if (!appointment) {
      throw createError("Appointment not found", 404);
    }

    if (
      authorizedDoctorId &&
      String(appointment.doctorId) !==
        String(authorizedDoctorId)
    ) {
      throw createError(
        "You cannot manage another doctor's appointments",
        403
      );
    }

    if (appointment.status === "completed") {
      return appointment;
    }

    if (appointment.status !== "in_consultation") {
      throw createError(
        "Only an active consultation can be completed",
        409
      );
    }

    const queueState = await QueueState.findOne({
      doctorId: appointment.doctorId,
      dateKey: appointment.dateKey,
    }).session(session);

    if (
      !queueState ||
      String(queueState.activeAppointmentId) !==
        String(appointment._id)
    ) {
      throw createError(
        "Appointment does not match the active queue",
        409
      );
    }

    appointment.status = "completed";
    appointment.completedAt = new Date();

    await appointment.save({ session });

    queueState.currentServingToken = null;
    queueState.activeAppointmentId = null;

    await queueState.save({ session });

    return appointment;
  });
};

// Retrieve daily queue

export const getDailyQueue = async (
  doctorId,
  dateKey
) => {
  const session = await mongoose.startSession();

  try {
    let result;

    await session.withTransaction(async () => {
      const queueState = await QueueState.findOne({
        doctorId,
        dateKey,
      })
        .session(session)
        .lean();

      const appointments = await Appointment.find({
        doctorId,
        dateKey,
        tokenNumber: { $type: "number" },
      })
        .populate("patientId", "name phone")
        .sort({ tokenNumber: 1 })
        .session(session)
        .lean();

      const waiting = appointments.filter(
        (item) => item.status === "checked_in"
      );

      const current = appointments.find(
        (item) =>
          item.status === "in_consultation"
      ) || null;

      const completed = appointments.filter(
        (item) => item.status === "completed"
      );

      result = {
        currentServingToken:
          queueState?.currentServingToken ?? null,

        current,
        waiting,
        completed,

        stats: {
          totalIssued: appointments.length,
          waiting: waiting.length,
          inConsultation: current ? 1 : 0,
          completed: completed.length,
        },
      };
    });

    return result;
  } finally {
    await session.endSession();
  }
};
