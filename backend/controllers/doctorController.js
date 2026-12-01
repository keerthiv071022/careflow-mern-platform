import mongoose from "mongoose";
import Doctor from "../models/Doctor.js";
import {
  generateDoctorSlots,
} from "../services/slotService.js";

import {
  parseClinicDate,
  getClinicNow,
} from "../utils/clinicTime.js";

const formatDoctor = (doctor) => ({
  id: doctor._id,
  name: doctor.userId?.name,
  specialty: doctor.specialty,
  qualification: doctor.qualification,
  experience: doctor.experience,
  consultationMinutes:
    doctor.consultationMinutes,
  bio: doctor.bio,
  image: doctor.image,
  active: doctor.active,
});

// Get all active doctors
export const getDoctors = async (
  req,
  res,
  next
) => {
  try {
    const search = String(
      req.query.search || ""
    ).trim().toLowerCase();

    const specialty = String(
      req.query.specialty || ""
    ).trim().toLowerCase();

    const doctors = await Doctor.find({
      active: true,
    })
      .populate("userId", "name")
      .sort({ experience: -1 });

    const filteredDoctors = doctors
      .filter((doctor) => doctor.userId)
      .filter((doctor) => {
        const matchesSearch =
          !search ||
          doctor.userId.name
            .toLowerCase()
            .includes(search) ||
          doctor.specialty
            .toLowerCase()
            .includes(search);

        const matchesSpecialty =
          !specialty ||
          doctor.specialty.toLowerCase() ===
            specialty;

        return matchesSearch && matchesSpecialty;
      })
      .map(formatDoctor);

    return res.status(200).json({
      success: true,
      count: filteredDoctors.length,
      doctors: filteredDoctors,
    });

  } catch (error) {
    next(error);
  }
};

// Get individual doctor
export const getDoctorById = async (
  req,
  res,
  next
) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid doctor ID",
      });
    }

    const doctor = await Doctor.findOne({
      _id: id,
      active: true,
    }).populate("userId", "name");

    if (!doctor || !doctor.userId) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found",
      });
    }

    return res.status(200).json({
      success: true,
      doctor: formatDoctor(doctor),
    });

  } catch (error) {
    next(error);
  }
};
export const getDoctorSlots = async (
  req,
  res,
  next
) => {
  try {
    const { id } = req.params;
    const { date } = req.query;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid doctor ID",
      });
    }

    const selectedDate = parseClinicDate(date);

    if (!selectedDate) {
      return res.status(400).json({
        success: false,
        message: "Provide a valid date in YYYY-MM-DD format",
      });
    }

    const today = getClinicNow().startOf("day");

    if (selectedDate < today) {
      return res.status(400).json({
        success: false,
        message: "Past dates are not allowed",
      });
    }

    // Limit bookings to the next 30 days
    if (
      selectedDate >
      today.plus({ days: 30 })
    ) {
      return res.status(400).json({
        success: false,
        message: "Appointments can be booked up to 30 days in advance",
      });
    }

    const doctor = await Doctor.findOne({
      _id: id,
      active: true,
    }).populate("userId", "name");

    if (!doctor || !doctor.userId) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found",
      });
    }

    const slots = await generateDoctorSlots(
      doctor,
      date
    );

    const availableCount = slots.filter(
      (slot) => slot.available
    ).length;

    return res.status(200).json({
      success: true,

      doctorId: doctor._id,

      doctorName: doctor.userId.name,

      date,

      timezone: "Asia/Kolkata",

      consultationMinutes:
        doctor.consultationMinutes,

      totalSlots: slots.length,

      availableSlots: availableCount,

      slots,
    });

  } catch (error) {
    next(error);
  }
};