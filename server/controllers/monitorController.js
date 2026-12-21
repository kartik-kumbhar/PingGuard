import mongoose from "mongoose";
import { z } from "zod";
import Check from "../models/Check.js";
import Incident from "../models/Incident.js";
import Monitor from "../models/Monitor.js";
import { validatePublicUrl } from "../utils/validateUrl.js";

// Validation schemas
// Validation schemas
const monitorFields = {
  name: z.string().trim().min(2).max(60),
  url: z.string().trim().min(1).max(2048),
  intervalMinutes: z.coerce
    .number()
    .int()
    .refine(
      (value) => [1, 5, 10].includes(value),
      "Interval must be 1, 5 or 10 minutes",
    ),
  expectedText: z.string().trim().max(500),
};

const createMonitorSchema = z.object({
  ...monitorFields,
  intervalMinutes: monitorFields.intervalMinutes.default(5),
  expectedText: monitorFields.expectedText.default(""),
});

// Must NOT use .default(): with Zod 4, createMonitorSchema.partial() still
// applies defaults, so PATCH {name} reset intervalMinutes and expectedText.
const updateMonitorSchema = z
  .object(monitorFields)
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

const isValidId = (id) => mongoose.isValidObjectId(id);

// CREATE MONITOR
export const createMonitor = async (req, res, next) => {
  try {
    const parsed = createMonitorSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid monitor details",
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const { name, url, intervalMinutes, expectedText } = parsed.data;

    const safeUrl = await validatePublicUrl(url);
    const normalizedUrl = new URL(url).href;

    const existingMonitor = await Monitor.findOne({
      userId: req.user.id,
      url: normalizedUrl,
    });

    if (existingMonitor) {
      return res.status(409).json({
        success: false,
        message: "This website is already added to your monitors.",
      });
    }
    const monitor = await Monitor.create({
      userId: req.user.id,
      name,
      url: safeUrl,
      intervalMinutes,
      expectedText,
      status: "unknown",
      consecutiveFailures: 0,
      nextCheckAt: new Date(),
    });

    return res.status(201).json({
      success: true,
      message: "Monitor created successfully",
      monitor,
    });
  } catch (error) {
    if (
      error.message.includes("URL") ||
      error.message.includes("hostname") ||
      error.message.includes("IP address") ||
      error.message.includes("HTTP") ||
      error.message.includes("credentials")
    ) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    next(error);
  }
};

// GET ALL USER MONITORS
export const getMonitors = async (req, res, next) => {
  try {
    const monitors = await Monitor.find({
      userId: req.user.id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: monitors.length,
      monitors,
    });
  } catch (error) {
    next(error);
  }
};

// GET SINGLE MONITOR
export const getMonitorById = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid monitor ID",
      });
    }

    const monitor = await Monitor.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!monitor) {
      return res.status(404).json({
        success: false,
        message: "Monitor not found",
      });
    }

    return res.status(200).json({
      success: true,
      monitor,
    });
  } catch (error) {
    next(error);
  }
};

// UPDATE MONITOR
export const updateMonitor = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid monitor ID",
      });
    }

    const parsed = updateMonitorSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid update details",
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const updates = { ...parsed.data };

    if (updates.url !== undefined) {
      updates.url = await validatePublicUrl(updates.url);

      const duplicate = await Monitor.findOne({
        userId: req.user.id,
        url: updates.url,
        _id: { $ne: req.params.id },
      });

      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "This website is already added to your monitors.",
        });
      }
    }

    const monitor = await Monitor.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!monitor) {
      return res.status(404).json({
        success: false,
        message: "Monitor not found",
      });
    }

    Object.assign(monitor, updates);

    // Schedule a fresh check if URL or interval changes.
    if (updates.url !== undefined || updates.intervalMinutes !== undefined) {
      monitor.nextCheckAt = new Date();
    }

    await monitor.save();

    return res.status(200).json({
      success: true,
      message: "Monitor updated successfully",
      monitor,
    });
  } catch (error) {
    if (
      error.message.includes("URL") ||
      error.message.includes("hostname") ||
      error.message.includes("IP address") ||
      error.message.includes("HTTP") ||
      error.message.includes("credentials")
    ) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    next(error);
  }
};

// DELETE MONITOR
export const deleteMonitor = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid monitor ID",
      });
    }

    const monitor = await Monitor.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!monitor) {
      return res.status(404).json({
        success: false,
        message: "Monitor not found",
      });
    }

    await Promise.all([
      Check.deleteMany({ monitorId: monitor._id }),
      Incident.deleteMany({ monitorId: monitor._id }),
    ]);
    
    return res.status(200).json({
      success: true,
      message: "Monitor deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};
