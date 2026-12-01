import express from "express";

import {
  getDoctorAppointments,
  getDoctorAvailability,
  updateDoctorAvailability,
} from "../controllers/doctorDashboardController.js";

import {
  protect,
  authorize,
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);
router.use(authorize("doctor"));

router.get(
  "/appointments",
  getDoctorAppointments
);

router.get(
  "/availability",
  getDoctorAvailability
);

router.patch(
  "/availability",
  updateDoctorAvailability
);

export default router;