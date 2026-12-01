
import mongoose from "mongoose";

const appointmentSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      required: function () {
        return this.source === "online";
      },
    },

    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
    },

    walkInName: {
      type: String,
      trim: true,
      default: "",
      maxlength: 100,
      required: function () {
        return this.source === "walk_in";
      },
    },

    walkInPhone: {
      type: String,
      trim: true,
      default: "",
      match: /^(\+?[0-9]{10,15})?$/,
    },

    // Walk-in duplicate request protection

    walkInRequestKey: {
      type: String,
      trim: true,
      maxlength: 100,
      select: false,
      default: undefined,
    },

    dateKey: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },

    startAt: {
      type: Date,
      required: true,
    },

    endAt: {
      type: Date,
      required: true,
      validate: {
        validator: function (value) {
          return value > this.startAt;
        },
        message: "Invalid appointment end time",
      },
    },

    source: {
      type: String,
      enum: ["online", "walk_in"],
      default: "online",
    },

    status: {
      type: String,
      enum: [
        "booked",
        "checked_in",
        "in_consultation",
        "completed",
        "cancelled",
        "no_show",
      ],
      default: "booked",
    },

    slotReserved: {
      type: Boolean,
      default: true,
    },

    tokenNumber: {
      type: Number,
      min: 1,
      default: null,
      validate: {
        validator: function (value) {
          return (
            value === null ||
            Number.isSafeInteger(value)
          );
        },
        message: "Token number must be a valid integer",
      },
    },

    checkedInAt: {
      type: Date,
      default: null,
    },

    consultationStartedAt: {
      type: Date,
      default: null,
    },

    completedAt: {
      type: Date,
      default: null,
    },

    cancelledAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate reserved slots

appointmentSchema.index(
  {
    doctorId: 1,
    startAt: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      slotReserved: true,
    },
  }
);

// Prevent duplicate queue tokens

appointmentSchema.index(
  {
    doctorId: 1,
    dateKey: 1,
    tokenNumber: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      tokenNumber: {
        $type: "number",
      },
    },
  }
);

// Only one active consultation per doctor per date

appointmentSchema.index(
  {
    doctorId: 1,
    dateKey: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      status: "in_consultation",
    },
  }
);

// Prevent duplicate walk-in registration requests

appointmentSchema.index(
  {
    walkInRequestKey: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      walkInRequestKey: {
        $type: "string",
      },
    },
  }
);

// Patient appointment history

appointmentSchema.index({
  patientId: 1,
  startAt: -1,
});

// Patient overlapping appointments

appointmentSchema.index({
  patientId: 1,
  status: 1,
  startAt: 1,
  endAt: 1,
});

// Doctor daily appointments

appointmentSchema.index({
  doctorId: 1,
  dateKey: 1,
  status: 1,
});

// Staff daily appointments and reports

appointmentSchema.index({
  dateKey: 1,
  startAt: 1,
});

// Doctor waiting queue

appointmentSchema.index({
  doctorId: 1,
  dateKey: 1,
  status: 1,
  tokenNumber: 1,
});

const Appointment = mongoose.model(
  "Appointment",
  appointmentSchema
);

export default Appointment;
