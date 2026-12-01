
import express from "express";

import {
  bookAppointment,
  getMyAppointments,
  cancelAppointment,
} from "../controllers/appointmentController.js";

import {
  checkInAppointment,
  completeAppointment,
} from "../controllers/queueController.js";

import {
  protect,
  authorize,
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

// Patient routes

router.post(
  "/",
  authorize("patient"),
  bookAppointment
);

router.get(
  "/mine",
  authorize("patient"),
  getMyAppointments
);

router.patch(
  "/:id/cancel",
  authorize("patient"),
  cancelAppointment
);

// Staff check-in

router.patch(
  "/:id/check-in",
  authorize("staff"),
  checkInAppointment
);

// Complete consultation

router.patch(
  "/:id/complete",
  authorize("doctor", "staff"),
  completeAppointment
);

export default router;