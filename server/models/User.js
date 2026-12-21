import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    organization: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    googleId: {
      type: String,
      unique: true,
      sparse: true,
    },

    passwordHash: {
      type: String,
      required: function () {
        return !this.googleId;
      },
      select: false,
    },

    alertEmail: {
      type: String,
      trim: true,
      lowercase: true,
    },

    telegramChatId: {
      type: String,
      default: null,
    },

    alertThreshold: {
      type: Number,
      default: 2,
      min: 1,
      max: 3,
    },

    emailEnabled: {
      type: Boolean,
      default: true,
    },

    telegramEnabled: {
      type: Boolean,
      default: false,
    },
    emailVerified: {
      type: Boolean,
    },
  },
  {
    timestamps: true,
  },
);

export default mongoose.model("User", userSchema);
