import express from "express";

import protect from "../middleware/authMiddleware.js";

import {
  getCheckHistory,
  getMonitorIncidents,
  getAllIncidents,
  getMonitorStats,
} from "../controllers/analyticsController.js";

const router = express.Router();

// // All incidents belonging to logged-in user.
router.get("/incidents", protect, getAllIncidents);

// Monitor-specific analytics.
router.get("/monitors/:monitorId/checks", protect, getCheckHistory);

router.get("/monitors/:monitorId/incidents", protect, getMonitorIncidents);

router.get("/monitors/:monitorId/stats", protect, getMonitorStats);

export default router;
