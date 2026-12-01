import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import mongoose from "mongoose";
import doctorRoutes from "./routes/doctorRoutes.js";
import Doctor from "./models/Doctor.js";
import Appointment from "./models/Appointment.js";
import appointmentRoutes from "./routes/appointmentRoutes.js";
import doctorDashboardRoutes from "./routes/doctorDashboardRoutes.js";
import staffRoutes from "./routes/staffRoutes.js";
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import User from "./models/User.js";
import QueueCounter from "./models/QueueCounter.js";
import QueueState from "./models/QueueState.js";
import queueRoutes from "./routes/queueRoutes.js";
dotenv.config();

const app = express();

// Allowed frontend origins
const allowedOrigins = (
  process.env.CLIENT_URL || "http://localhost:5173"
)
  .split(",")
  .map((origin) => origin.trim());

// Middleware
app.use(helmet());

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(
        new Error("Origin not allowed by CORS")
      );
    },
  })
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

app.use(
  morgan(
    process.env.NODE_ENV === "production"
      ? "combined"
      : "dev"
  )
);

// Root API
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "CareFlow API is running",
    version: "1.0.0",
  });
});

// Health API
app.get("/api/health", (req, res) => {
  const connected = mongoose.connection.readyState === 1;

  res.status(connected ? 200 : 503).json({
    success: connected,
    service: "CareFlow Backend",
    database: connected
      ? "Connected"
      : "Disconnected",
  });
});

// Authentication routes
app.use("/api/auth", authRoutes);
app.use("/api/doctors", doctorRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/doctor", doctorDashboardRoutes);
app.use("/api/staff",staffRoutes);
app.use("/api/queues", queueRoutes);
// Route not found
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.message);

  const status =
    err.message === "Origin not allowed by CORS"
      ? 403
      : err.status === 400
      ? 400
      : 500;

  res.status(status).json({
    success: false,
    message:
      status === 500
        ? "Internal server error"
        : status === 403
        ? "Origin not allowed"
        : "Invalid request",
  });
});

const PORT = process.env.PORT || 5000;

// Start server
const startServer = async () => {
  try {
    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is missing");
    }

    await connectDB();

    await User.init();
await Doctor.init();
await Appointment.init();
await QueueCounter.init();
await QueueState.init();


    app.listen(PORT, () => {
      console.log(
        `CareFlow server running on port ${PORT}`
      );
    });
  } catch (error) {
    console.error("Startup error:", error.message);
    process.exit(1);
  }
};

startServer();