import mongoose from "mongoose";

import Monitor from "../models/Monitor.js";
import Check from "../models/Check.js";
import Incident from "../models/Incident.js";

// Validate monitor ID and check ownership.
const getOwnedMonitor = async (monitorId, userId) => {
  if (!mongoose.isValidObjectId(monitorId)) {
    return null;
  }

  return Monitor.findOne({
    _id: monitorId,
    userId,
  });
};

// Parse pagination parameters.
const getPagination = (query) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);

  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(query.limit, 10) || 20),
  );

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
};

// Parse optional date filters.
const getDateRange = (query) => {
  const from = query.from ? new Date(query.from) : null;
  const to = query.to ? new Date(query.to) : null;

  if (
    (from && Number.isNaN(from.getTime())) ||
    (to && Number.isNaN(to.getTime()))
  ) {
    return { error: "Invalid date format." };
  }

  if (from && to && from > to) {
    return { error: "'from' must be earlier than 'to'." };
  }

  const range = {};

  if (from) range.$gte = from;
  if (to) range.$lte = to;

  // Return null when no date filters are provided.
  return {
    range: from || to ? range : null,
  };
}; 

// GET /api/monitors/:monitorId/checks
export const getCheckHistory = async (req, res, next) => {
  try {
    const monitor = await getOwnedMonitor(req.params.monitorId, req.user.id);

    if (!monitor) {
      return res.status(404).json({
        message: "Monitor not found.",
      });
    }

    const { page, limit, skip } = getPagination(req.query);
    const dateResult = getDateRange(req.query);

    if (dateResult.error) {
      return res.status(400).json({
        message: dateResult.error,
      });
    }

    const filter = {
      monitorId: monitor._id,
    };

    if (dateResult.range) {
      filter.checkedAt = dateResult.range;
    }

    const [checks, total] = await Promise.all([
      Check.find(filter).sort({ checkedAt: -1 }).skip(skip).limit(limit).lean(),

      Check.countDocuments(filter),
    ]);

    return res.status(200).json({
      monitorId: monitor._id,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      checks,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/monitors/:monitorId/incidents
export const getMonitorIncidents = async (req, res, next) => {
  try {
    const monitor = await getOwnedMonitor(req.params.monitorId, req.user.id);

    if (!monitor) {
      return res.status(404).json({
        message: "Monitor not found.",
      });
    }

    const { page, limit, skip } = getPagination(req.query);

    const dateResult = getDateRange(req.query);

    if (dateResult.error) {
      return res.status(400).json({
        message: dateResult.error,
      });
    }

    const filter = {
      monitorId: monitor._id,
      userId: req.user.id,
    };

    if (req.query.status === "open") {
      filter.resolvedAt = null;
    } else if (req.query.status === "resolved") {
      filter.resolvedAt = { $ne: null };
    } else if (req.query.status && req.query.status !== "all") {
      return res.status(400).json({
        message: "Status must be open, resolved, or all.",
      });
    }

    if (dateResult.range) {
      filter.startedAt = dateResult.range;
    }

    const [incidents, total] = await Promise.all([
      Incident.find(filter)
        .sort({ startedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      Incident.countDocuments(filter),
    ]);

    return res.status(200).json({
      monitorId: monitor._id,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      incidents,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/incidents
export const getAllIncidents = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);

    const dateResult = getDateRange(req.query);

    if (dateResult.error) {
      return res.status(400).json({
        message: dateResult.error,
      });
    }

    const filter = {
      userId: req.user.id,
    };

    if (req.query.status === "open") {
      filter.resolvedAt = null;
    } else if (req.query.status === "resolved") {
      filter.resolvedAt = { $ne: null };
    } else if (req.query.status && req.query.status !== "all") {
      return res.status(400).json({
        message: "Status must be open, resolved, or all.",
      });
    }

    if (dateResult.range) {
      filter.startedAt = dateResult.range;
    }

    const [incidents, total] = await Promise.all([
      Incident.find(filter)
        .populate("monitorId", "name url status")
        .sort({ startedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      Incident.countDocuments(filter),
    ]);

    return res.status(200).json({
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      incidents,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/monitors/:monitorId/stats
export const getMonitorStats = async (req, res, next) => {
  try {
    const monitor = await getOwnedMonitor(req.params.monitorId, req.user.id);

    if (!monitor) {
      return res.status(404).json({
        message: "Monitor not found.",
      });
    }

    const dateResult = getDateRange(req.query);

    if (dateResult.error) {
      return res.status(400).json({
        message: dateResult.error,
      });
    }

    // Default statistics period: last 24 hours.
    const now = new Date();

    const checkedAt = dateResult.range || {
      $gte: new Date(now.getTime() - 24 * 60 * 60 * 1000),
      $lte: now,
    };

    const checkFilter = {
      monitorId: monitor._id,
      checkedAt,
    };

    const incidentFilter = {
      monitorId: monitor._id,
      userId: req.user.id,
    };

    if (dateResult.range) {
      incidentFilter.startedAt = dateResult.range;
    } else {
      incidentFilter.startedAt = {
        $gte: new Date(now.getTime() - 24 * 60 * 60 * 1000),
        $lte: now,
      };
    }

    const [checkStats, totalIncidents, openIncidents] = await Promise.all([
      Check.aggregate([
        { $match: checkFilter },
        {
          $group: {
            _id: null,

            totalChecks: { $sum: 1 },

            successfulChecks: {
              $sum: {
                $cond: [{ $eq: ["$up", true] }, 1, 0],
              },
            },

            failedChecks: {
              $sum: {
                $cond: [{ $eq: ["$up", false] }, 1, 0],
              },
            },

            averageResponseMs: {
              $avg: "$responseMs",
            },

            minResponseMs: {
              $min: "$responseMs",
            },

            maxResponseMs: {
              $max: "$responseMs",
            },
          },
        },
      ]),

      Incident.countDocuments(incidentFilter),

      Incident.countDocuments({
        monitorId: monitor._id,
        userId: req.user.id,
        resolvedAt: null,
      }),
    ]);

    const stats = checkStats[0] || {
      totalChecks: 0,
      successfulChecks: 0,
      failedChecks: 0,
      averageResponseMs: null,
      minResponseMs: null,
      maxResponseMs: null,
    };

    const uptimePercentage =
      stats.totalChecks > 0
        ? Number(
            ((stats.successfulChecks / stats.totalChecks) * 100).toFixed(2),
          )
        : null;

    return res.status(200).json({
      monitor: {
        id: monitor._id,
        name: monitor.name,
        url: monitor.url,
        currentStatus: monitor.status,
      },

      period: {
        from: checkedAt.$gte,
        to: checkedAt.$lte,
      },

      statistics: {
        totalChecks: stats.totalChecks,
        successfulChecks: stats.successfulChecks,
        failedChecks: stats.failedChecks,
        uptimePercentage,
        averageResponseMs:
          stats.averageResponseMs === null
            ? null
            : Math.round(stats.averageResponseMs),
        minResponseMs: stats.minResponseMs,
        maxResponseMs: stats.maxResponseMs,
        totalIncidents,
        openIncidents,
      },
    });
  } catch (error) {
    next(error);
  }
};
