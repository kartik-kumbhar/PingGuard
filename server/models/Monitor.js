import mongoose from "mongoose";

const monitorSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },

    url: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2048,
    },

    intervalMinutes: {
      type: Number,
      enum: [1, 5, 10],
      default: 5,
      required: true,
    },

    expectedText: {
      type: String,
      default: "",
      trim: true,
      maxlength: 500,
    },

    status: {
      type: String,
      enum: ["up", "down", "unknown"],
      default: "unknown",
    },

    consecutiveFailures: {
      type: Number,
      default: 0,
      min: 0,
    },

    lastCheckedAt: {
      type: Date,
      default: null,
    },

    nextCheckAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  },
);

// Helps retrieve a user's monitors efficiently.
monitorSchema.index({ userId: 1, createdAt: -1 });

const Monitor = mongoose.model("Monitor", monitorSchema);

export default Monitor;
