import mongoose from "mongoose";

const checkSchema = new mongoose.Schema(
  {
    monitorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Monitor",
      required: true,
      index: true,
    },

    checkedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },

    up: {
      type: Boolean,
      required: true,
    },

    statusCode: {
      type: Number,
      default: null,
    },

    responseMs: {
      type: Number,
      default: null,
    },

    error: {
      type: String,
      default: null,
      maxlength: 500,
    },
  },
  {
    timestamps: true,
  },
);

// Efficient retrieval of recent checks.
checkSchema.index({
  monitorId: 1,
  checkedAt: -1,
});

const Check = mongoose.model("Check", checkSchema);

export default Check;
