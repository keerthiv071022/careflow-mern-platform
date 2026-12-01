
import mongoose from "mongoose";

const queueCounterSchema = new mongoose.Schema(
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

    lastIssuedToken: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isInteger,
    },
  },
  {
    timestamps: true,
  }
);

// One token counter per doctor per day

queueCounterSchema.index(
  {
    doctorId: 1,
    dateKey: 1,
  },
  {
    unique: true,
  }
);

const QueueCounter = mongoose.model(
  "QueueCounter",
  queueCounterSchema
);

export default QueueCounter;
