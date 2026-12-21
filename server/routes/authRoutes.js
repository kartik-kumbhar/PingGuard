import express from "express";

import {
  register,
  verifyEmail,
  resendVerification,
  // googleAuth,
  login,
  getMe,
  updateMe,
} from "../controllers/authController.js";

import protect from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register", register);
router.get("/verify-email", verifyEmail);
router.post("/resend-verification", resendVerification);
// router.post("/google", googleAuth);
router.post("/login", login);
router.get("/me", protect, getMe);
router.patch("/me", protect, updateMe);

export default router;
