
import express from "express";

import {
  getStaffAppointments,
  registerWalkIn,
} from "../controllers/staffController.js";

import {
  getDailyReport,
} from "../controllers/reportController.js";

import {
  protect,
  authorize,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Protect all staff routes

router.use(protect);

router.use(authorize("staff"));

// Appointment management

router.get(
  "/appointments",
  getStaffAppointments
);

// Walk-in registration

router.post(
  "/walk-ins",
  registerWalkIn
);

// Daily reports and analytics

router.get(
  "/reports/daily",
  getDailyReport
);

export default router;
