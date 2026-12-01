import express from "express";
import { body } from "express-validator";

import {
  register,
  login,
  getMe,
} from "../controllers/authController.js";

import {
  protect,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Register patient
router.post(
  "/register",
  [
    body("name")
      .isString()
      .bail()
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage("Enter a valid full name"),

    body("email")
      .isEmail()
      .withMessage("Enter a valid email address"),

    body("password")
      .isString()
      .bail()
      .isLength({ min: 8 })
      .withMessage("Password must contain at least 8 characters")
      .bail()
      .custom((value) => Buffer.byteLength(value, "utf8") <= 72)
      .withMessage("Password must not exceed 72 bytes"),

    body("phone")
      .optional({ values: "falsy" })
      .isString()
      .bail()
      .matches(/^\+?[0-9]{10,15}$/)
      .withMessage("Enter a valid phone number"),
  ],
  register
);

// Login
router.post(
  "/login",
  [
    body("email")
      .isEmail()
      .withMessage("Enter a valid email address"),

    body("password")
      .isString()
      .bail()
      .notEmpty()
      .withMessage("Password is required")
      .bail()
      .custom((value) => Buffer.byteLength(value, "utf8") <= 72)
      .withMessage("Invalid password"),
  ],
  login
);

// Current user profile
router.get("/me", protect, getMe);

export default router;