
import mongoose from "mongoose";

const queueStateSchema = new mongoose.Schema(
  {
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
    },

    dateKey: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },

    currentServingToken: {
      type: Number,
      default: null,
      min: 1,
      validate: {
        validator: (value) =>
          value === null || Number.isInteger(value),
        message: "Invalid serving token",
      },
    },

    activeAppointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Appointment",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Only one queue state per doctor per day

queueStateSchema.index(
  {
    doctorId: 1,
    dateKey: 1,
  },
  {
    unique: true,
  }
);

const QueueState = mongoose.model(
  "QueueState",
  queueStateSchema
);

export default QueueState;
