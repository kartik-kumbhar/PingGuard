import mongoose from "mongoose";

const incidentSchema = new mongoose.Schema(
  {
    monitorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Monitor",
      required: true,
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    startedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },

    resolvedAt: {
      type: Date,
      default: null,
    },

    durationMs: {
      type: Number,
      default: null,
    },

    failureCount: {
      type: Number,
      default: 0,
    },

    lastFailureAt: {
      type: Date,
      default: null,
    },

    lastStatusCode: {
      type: Number,
      default: null,
    },

    lastError: {
      type: String,
      default: null,
    },
    outageEmailSentAt: {
      type: Date,
      default: null,
    },

    recoveryEmailSentAt: {
      type: Date,
      default: null,
    },

    // True when no email will ever be sent for this incident.
    emailSkipped: {
      type: Boolean,
      default: false,
    },

    // Failed send attempts; retries stop after a limit.
    emailAttempts: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  },
);

// Only one unresolved incident per monitor.
incidentSchema.index(
  { monitorId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      resolvedAt: null,
    },
  },
);

incidentSchema.index({ userId: 1, startedAt: -1 });

const Incident = mongoose.model("Incident", incidentSchema);

export default Incident;
