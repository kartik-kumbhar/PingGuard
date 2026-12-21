import express from "express";

import protect from "../middleware/authMiddleware.js";

import {
  createMonitor,
  getMonitors,
  getMonitorById,
  updateMonitor,
  deleteMonitor,
} from "../controllers/monitorController.js";

const router = express.Router();

// Every monitor route requires authentication.
router.use(protect);

router.route("/").post(createMonitor).get(getMonitors);

router
  .route("/:id")
  .get(getMonitorById)
  .patch(updateMonitor)
  .delete(deleteMonitor);

export default router;
