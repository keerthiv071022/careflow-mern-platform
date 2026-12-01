
import mongoose from "mongoose";

import Doctor from "../models/Doctor.js";

import {
  checkInPatient,
  startNextPatient,
  completeConsultation,
  getDailyQueue,
} from "../services/queueService.js";

import {
  getClinicToday,
  parseClinicDate,
} from "../utils/clinicTime.js";

// Common queue error handler

const handleQueueError = (error, res, next) => {
  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message:
        "Concurrent queue update detected. Please refresh and retry.",
    });
  }

  if (error.status) {
    return res.status(error.status).json({
      success: false,
      message: error.message,
    });
  }

  return next(error);
};

// Custom error helper

const createError = (message, status) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

// Validate doctor and role permissions

const getAuthorizedDoctor = async (req, doctorId) => {
  const doctor = await Doctor.findById(doctorId)
    .populate("userId", "name");

  if (!doctor || !doctor.userId) {
    throw createError("Doctor not found", 404);
  }

  if (
    req.user.role === "doctor" &&
    String(doctor.userId._id) !== String(req.user._id)
  ) {
    throw createError(
      "You cannot manage another doctor's queue",
      403
    );
  }

  return doctor;
};

// Format appointment information for doctor and staff

const formatQueueAppointment = (appointment) => {
  if (!appointment) return null;

  return {
    id: appointment._id,

    patientName:
      appointment.patientId?.name ||
      appointment.walkInName ||
      "Unknown Patient",

    patientPhone:
      appointment.patientId?.phone ||
      appointment.walkInPhone ||
      "",

    doctorId: appointment.doctorId,

    dateKey: appointment.dateKey,

    tokenNumber: appointment.tokenNumber,

    source: appointment.source,

    status: appointment.status,

    startAt: appointment.startAt,

    checkedInAt: appointment.checkedInAt,

    consultationStartedAt:
      appointment.consultationStartedAt,

    completedAt: appointment.completedAt,
  };
};

// ==========================================
// 1. CHECK IN PATIENT
// PATCH /api/appointments/:id/check-in
// ==========================================

export const checkInAppointment = async (
  req,
  res,
  next
) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid appointment ID",
      });
    }

    const result = await checkInPatient(id);

    const { appointment, alreadyCheckedIn } = result;

    return res.status(200).json({
      success: true,

      message: alreadyCheckedIn
        ? "Patient has already been checked in"
        : "Patient checked in successfully",

      alreadyCheckedIn,

      appointment: {
        id: appointment._id,

        doctorId: appointment.doctorId,

        dateKey: appointment.dateKey,

        status: appointment.status,

        source: appointment.source,

        tokenNumber: appointment.tokenNumber,

        checkedInAt: appointment.checkedInAt,
      },
    });
  } catch (error) {
    return handleQueueError(error, res, next);
  }
};

// ==========================================
// 2. GET DAILY QUEUE
// GET /api/queues/:doctorId?date=YYYY-MM-DD
// ==========================================

export const getQueue = async (
  req,
  res,
  next
) => {
  try {
    const { doctorId } = req.params;

    const date =
      req.query.date || getClinicToday();

    if (!mongoose.isValidObjectId(doctorId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid doctor ID",
      });
    }

    if (!parseClinicDate(date)) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid date. Use YYYY-MM-DD format.",
      });
    }

    const doctor = await getAuthorizedDoctor(
      req,
      doctorId
    );

    const queue = await getDailyQueue(
      doctor._id,
      date
    );

    const doctorInfo = {
      id: doctor._id,

      name: doctor.userId.name,

      specialty: doctor.specialty,

      image: doctor.image,

      consultationMinutes:
        doctor.consultationMinutes,
    };

    // Patient response
    // Never expose other patients' personal details

    if (req.user.role === "patient") {
      const allQueueAppointments = [
        ...queue.waiting,
        ...(queue.current ? [queue.current] : []),
        ...queue.completed,
      ];

      const myAppointments = allQueueAppointments
        .filter(
          (appointment) =>
            appointment.patientId &&
            String(appointment.patientId._id) ===
              String(req.user._id)
        )
        .map((appointment) => {
          let patientsAhead = 0;

          if (appointment.status === "checked_in") {
            const waitingAhead = queue.waiting.filter(
              (patient) =>
                patient.tokenNumber <
                appointment.tokenNumber
            ).length;

            const activeConsultation =
              queue.current ? 1 : 0;

            patientsAhead =
              waitingAhead + activeConsultation;
          }

          return {
            id: appointment._id,

            tokenNumber: appointment.tokenNumber,

            status: appointment.status,

            patientsAhead,

            checkedInAt: appointment.checkedInAt,

            consultationStartedAt:
              appointment.consultationStartedAt,

            completedAt: appointment.completedAt,
          };
        });

      return res.status(200).json({
        success: true,

        date,

        doctor: doctorInfo,

        currentServingToken:
          queue.currentServingToken,

        stats: queue.stats,

        myAppointments,
      });
    }

    // Doctor and staff response

    return res.status(200).json({
      success: true,

      date,

      doctor: doctorInfo,

      currentServingToken:
        queue.currentServingToken,

      currentPatient:
        formatQueueAppointment(queue.current),

      waitingPatients:
        queue.waiting.map(formatQueueAppointment),

      completedPatients:
        queue.completed.map(formatQueueAppointment),

      stats: queue.stats,
    });
  } catch (error) {
    return handleQueueError(error, res, next);
  }
};

// ==========================================
// 3. START NEXT PATIENT
// POST /api/queues/:doctorId/start-next
// ==========================================

export const startNext = async (
  req,
  res,
  next
) => {
  try {
    const { doctorId } = req.params;

    const date =
      req.body?.date || getClinicToday();

    if (!mongoose.isValidObjectId(doctorId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid doctor ID",
      });
    }

    if (!parseClinicDate(date)) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid date. Use YYYY-MM-DD format.",
      });
    }

    const doctor = await getAuthorizedDoctor(
      req,
      doctorId
    );

    const appointment = await startNextPatient(
      doctor._id,
      date
    );

    // Reload after the transaction has finished

    const populatedAppointment =
      await appointment.constructor
        .findById(appointment._id)
        .populate("patientId", "name phone");

    return res.status(200).json({
      success: true,

      message:
        "Consultation started successfully",

      appointment: formatQueueAppointment(
        populatedAppointment || appointment
      ),
    });
  } catch (error) {
    return handleQueueError(error, res, next);
  }
};

// ==========================================
// 4. COMPLETE CONSULTATION
// PATCH /api/appointments/:id/complete
// ==========================================

export const completeAppointment = async (
  req,
  res,
  next
) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid appointment ID",
      });
    }

    let authorizedDoctorId = null;

    // Doctors can complete only their own appointments

    if (req.user.role === "doctor") {
      const doctor = await Doctor.findOne({
        userId: req.user._id,
      });

      if (!doctor) {
        return res.status(404).json({
          success: false,
          message: "Doctor profile not found",
        });
      }

      authorizedDoctorId = doctor._id;
    }

    const appointment = await completeConsultation(
      id,
      authorizedDoctorId
    );

    // Reload after the transaction has finished

    const populatedAppointment =
      await appointment.constructor
        .findById(appointment._id)
        .populate("patientId", "name phone");

    return res.status(200).json({
      success: true,

      message:
        "Consultation completed successfully",

      appointment: formatQueueAppointment(
        populatedAppointment || appointment
      ),
    });
  } catch (error) {
    return handleQueueError(error, res, next);
  }
};
