
import mongoose from "mongoose";

// ========================================
// WEEKLY AVAILABILITY SCHEMA
// ========================================

const availabilitySchema = new mongoose.Schema(
  {
    day: {
      type: Number,
      required: true,
      min: 0,
      max: 6,

      validate: {
        validator: Number.isInteger,
        message: "Day must be an integer",
      },
    },

    start: {
      type: String,
      required: true,
      match: /^([01]\d|2[0-3]):[0-5]\d$/,
    },

    end: {
      type: String,
      required: true,
      match: /^([01]\d|2[0-3]):[0-5]\d$/,

      validate: {
        validator: function (value) {
          return value > this.start;
        },

        message:
          "End time must be after start time",
      },
    },
  },

  {
    _id: false,
  }
);

// ========================================
// DOCTOR SCHEMA
// ========================================

const doctorSchema = new mongoose.Schema(
  {
    // Doctor account reference

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    // Professional information

    specialty: {
      type: String,
      required: true,
      trim: true,
    },

    qualification: {
      type: String,
      required: true,
      trim: true,
    },

    experience: {
      type: Number,
      default: 0,
      min: 0,
    },

    bio: {
      type: String,
      default: "",
      maxlength: 1000,
    },

    image: {
      type: String,
      default: "",
    },

    // Consultation duration

    consultationMinutes: {
      type: Number,
      required: true,
      default: 30,
      min: 10,
      max: 120,

      validate: {
        validator: Number.isInteger,

        message:
          "Consultation duration must be a whole number",
      },
    },

    // Doctor availability status

    active: {
      type: Boolean,
      default: true,
    },

    // Weekly consultation schedule

    weeklyAvailability: {
      type: [availabilitySchema],
      default: [],
    },

    // Unavailable clinic dates

    blockedDates: {
      type: [
        {
          type: String,
          match: /^\d{4}-\d{2}-\d{2}$/,
        },
      ],

      default: [],
    },
  },

  {
    timestamps: true,

    // Explicitly preserve document versioning.
    // Used by our transaction-based locking.

    versionKey: "__v",

    // Detect conflicting document save operations.

    optimisticConcurrency: true,
  }
);

// ========================================
// DATABASE INDEXES
// ========================================

// Optimize doctor directory filtering

doctorSchema.index({
  specialty: 1,
  active: 1,
});

// ========================================
// CREATE DOCTOR MODEL
// ========================================

const Doctor = mongoose.model(
  "Doctor",
  doctorSchema
);

export default Doctor;
