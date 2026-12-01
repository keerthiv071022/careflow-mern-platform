
import Appointment from "../models/Appointment.js";
import Doctor from "../models/Doctor.js";

import {
  getClinicToday,
  parseClinicDate,
} from "../utils/clinicTime.js";

// Generate appointment statistics

const calculateStats = (appointments) => {
  const total = appointments.length;

  const booked = appointments.filter(
    (item) => item.status === "booked"
  ).length;

  const waiting = appointments.filter(
    (item) => item.status === "checked_in"
  ).length;

  const inConsultation = appointments.filter(
    (item) => item.status === "in_consultation"
  ).length;

  const completed = appointments.filter(
    (item) => item.status === "completed"
  ).length;

  const cancelled = appointments.filter(
    (item) => item.status === "cancelled"
  ).length;

  const noShow = appointments.filter(
    (item) => item.status === "no_show"
  ).length;

  const onlineBookings = appointments.filter(
    (item) => item.source === "online"
  ).length;

  const walkIns = appointments.filter(
    (item) => item.source === "walk_in"
  ).length;

  // Calculate actual waiting time

  const waitingTimes = appointments
    .filter(
      (item) =>
        item.checkedInAt &&
        item.consultationStartedAt
    )
    .map((item) => {
      const checkIn = new Date(
        item.checkedInAt
      ).getTime();

      const started = new Date(
        item.consultationStartedAt
      ).getTime();

      return (started - checkIn) / 60000;
    })
    .filter(
      (minutes) =>
        Number.isFinite(minutes) &&
        minutes >= 0
    );

  const averageWaitingTime =
    waitingTimes.length > 0
      ? Math.round(
          waitingTimes.reduce(
            (sum, value) => sum + value,
            0
          ) / waitingTimes.length
        )
      : null;

  // Calculate consultation duration

  const consultationTimes = appointments
    .filter(
      (item) =>
        item.status === "completed" &&
        item.consultationStartedAt &&
        item.completedAt
    )
    .map((item) => {
      const started = new Date(
        item.consultationStartedAt
      ).getTime();

      const completed = new Date(
        item.completedAt
      ).getTime();

      return (completed - started) / 60000;
    })
    .filter(
      (minutes) =>
        Number.isFinite(minutes) &&
        minutes >= 0
    );

  const averageConsultationTime =
    consultationTimes.length > 0
      ? Math.round(
          consultationTimes.reduce(
            (sum, value) => sum + value,
            0
          ) / consultationTimes.length
        )
      : null;

  const completionRate =
    total > 0
      ? Math.round((completed / total) * 100)
      : 0;

  return {
    total,
    booked,
    waiting,
    inConsultation,
    completed,
    cancelled,
    noShow,
    onlineBookings,
    walkIns,
    averageWaitingTime,
    averageConsultationTime,
    waitingTimeSamples: waitingTimes.length,
    consultationTimeSamples:
      consultationTimes.length,
    completionRate,
  };
};

// GET /api/staff/reports/daily

export const getDailyReport = async (
  req,
  res,
  next
) => {
  try {
    const date =
      req.query.date || getClinicToday();

    if (!parseClinicDate(date)) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid date. Use YYYY-MM-DD format.",
      });
    }

    // Retrieve only fields required for reports

    const appointments = await Appointment.find({
      dateKey: date,
    })
      .select(
        "doctorId status source checkedInAt consultationStartedAt completedAt"
      )
      .lean();

    const doctors = await Doctor.find()
      .select("userId specialty image active")
      .populate("userId", "name")
      .lean();

    // Overall clinic statistics

    const stats = calculateStats(appointments);

    // Group appointments by doctor

    const appointmentsByDoctor = new Map();

    for (const appointment of appointments) {
      const doctorId = String(
        appointment.doctorId
      );

      if (!appointmentsByDoctor.has(doctorId)) {
        appointmentsByDoctor.set(doctorId, []);
      }

      appointmentsByDoctor
        .get(doctorId)
        .push(appointment);
    }

    // Doctor-wise statistics

    const doctorReports = doctors.map((doctor) => {
      const doctorAppointments =
        appointmentsByDoctor.get(
          String(doctor._id)
        ) || [];

      return {
        id: doctor._id,

        name:
          doctor.userId?.name ||
          "Unknown Doctor",

        specialty: doctor.specialty,

        image: doctor.image,

        active: doctor.active,

        ...calculateStats(doctorAppointments),
      };
    });

    // Include historical appointments if a doctor
    // profile is no longer available

    const knownDoctorIds = new Set(
      doctors.map((doctor) => String(doctor._id))
    );

    for (const [
      doctorId,
      doctorAppointments,
    ] of appointmentsByDoctor) {
      if (!knownDoctorIds.has(doctorId)) {
        doctorReports.push({
          id: doctorId,
          name: "Unavailable Doctor Profile",
          specialty: "Unknown",
          image: "",
          active: false,
          ...calculateStats(doctorAppointments),
        });
      }
    }

    doctorReports.sort(
      (a, b) => b.total - a.total
    );

    // Appointment status chart

    const statusDistribution = [
      {
        name: "Booked",
        value: stats.booked,
        color: "#3b82f6",
      },
      {
        name: "Checked In",
        value: stats.waiting,
        color: "#f59e0b",
      },
      {
        name: "In Consultation",
        value: stats.inConsultation,
        color: "#8b5cf6",
      },
      {
        name: "Completed",
        value: stats.completed,
        color: "#10b981",
      },
      {
        name: "Cancelled",
        value: stats.cancelled,
        color: "#ef4444",
      },
      {
        name: "No Show",
        value: stats.noShow,
        color: "#64748b",
      },
    ];

    // Booking source chart

    const sourceDistribution = [
      {
        name: "Online Bookings",
        value: stats.onlineBookings,
        color: "#0f766e",
      },
      {
        name: "Walk-in Patients",
        value: stats.walkIns,
        color: "#8b5cf6",
      },
    ];

    return res.status(200).json({
      success: true,

      date,

      timezone: "Asia/Kolkata",

      generatedAt: new Date().toISOString(),

      stats: {
        ...stats,

        activeDoctors: doctors.filter(
          (doctor) => doctor.active
        ).length,

        doctorsWithAppointments:
          appointmentsByDoctor.size,
      },

      statusDistribution,

      sourceDistribution,

      doctorReports,
    });
  } catch (error) {
    next(error);
  }
};
