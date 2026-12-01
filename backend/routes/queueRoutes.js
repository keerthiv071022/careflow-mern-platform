
import express from "express";

import {
  getQueue,
  startNext,
} from "../controllers/queueController.js";

import {
  protect,
  authorize,
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

// View queue

router.get(
  "/:doctorId",
  authorize("patient", "doctor", "staff"),
  getQueue
);

// Start next consultation

router.post(
  "/:doctorId/start-next",
  authorize("doctor", "staff"),
  startNext
);

export default router;