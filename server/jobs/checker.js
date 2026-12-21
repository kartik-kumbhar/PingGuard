import cron from "node-cron";
import pLimit from "p-limit";

import Monitor from "../models/Monitor.js";
import Check from "../models/Check.js";
import User from "../models/User.js";
import { sendPendingIncidentEmails } from "../services/incidentEmailService.js";
import { checkWebsite } from "../services/monitorService.js";

import { openIncident, resolveIncident } from "../services/incidentService.js";

const CONCURRENCY_LIMIT = 10;
const MAX_MONITORS_PER_RUN = 500;

const limit = pLimit(CONCURRENCY_LIMIT);

let isRunning = false;

// Process one monitor.
const processMonitor = async (monitor) => {
  try {
    const checkedAt = new Date();

    // Perform website health check.
    const result = await checkWebsite(monitor.url, monitor.expectedText || "");

    // Save check history.
    const check = await Check.create({
      monitorId: monitor._id,
      checkedAt,
      up: result.up,
      statusCode: result.statusCode,
      responseMs: result.responseMs,
      error: result.error,
    });

    // Get user's failure threshold.
    const user = await User.findById(monitor.userId).select("alertThreshold");

    const threshold = Math.min(
      3,
      Math.max(1, Number(user?.alertThreshold) || 2),
    );

    if (result.up) {
      // Successful check.
      monitor.consecutiveFailures = 0;
      monitor.status = "up";

      // Close any existing incident.
      await resolveIncident(monitor, checkedAt);
    } else {
      // Failed check.
      monitor.consecutiveFailures = (monitor.consecutiveFailures || 0) + 1;

      // Mark DOWN only after reaching threshold.
      if (monitor.consecutiveFailures >= threshold) {
        monitor.status = "down";

        // Create or update the open incident.
        await openIncident(monitor, check);
      }
    }

    // Schedule next check.
    monitor.lastCheckedAt = checkedAt;

    monitor.nextCheckAt = new Date(
      checkedAt.getTime() + monitor.intervalMinutes * 60 * 1000,
    );

    await monitor.save();

    // console.log(
    //   `[${monitor.status.toUpperCase()}] ${monitor.name} | ` +
    //     `Failures: ${monitor.consecutiveFailures} | ` +
    //     `Response: ${result.responseMs}ms`,
    // );
  } catch (error) {
    console.error(`Monitor processing failed (${monitor._id}):`, error.message);
  }
};

// Find and process all due monitors.
export const runMonitorChecks = async () => {
  if (isRunning) {
    console.log("Previous checker run is still running.");
    return;
  }

  isRunning = true;

  try {
    const now = new Date();

    const dueMonitors = await Monitor.find({
      nextCheckAt: { $lte: now },
    })
      .sort({ nextCheckAt: 1 })
      .limit(MAX_MONITORS_PER_RUN);

    if (dueMonitors.length === 0) {
      // console.log("No monitors are due for checking.");
      return;
    }

    // console.log(`Starting checks for ${dueMonitors.length} monitors.`);

    await Promise.all(
      dueMonitors.map((monitor) => limit(() => processMonitor(monitor))),
    );

    // console.log("Monitor checking completed.");
  } catch (error) {
    console.error("Checker error:", error.message);
  } finally {
    isRunning = false;
  }
};

// Start automatic scheduler.
export const startMonitorScheduler = () => {
  console.log("Monitor scheduler started.");

  const runScheduledTasks = async () => {
    await runMonitorChecks();
    await sendPendingIncidentEmails();
  };

  cron.schedule("* * * * *", () => {
    runScheduledTasks();
  });

  // Run once immediately after server startup.
  runScheduledTasks();
};
