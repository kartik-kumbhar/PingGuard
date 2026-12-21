import Incident from "../models/Incident.js";

export const openIncident = async (monitor, check) => {
  // Check whether an incident is already open.
  const existingIncident = await Incident.findOne({
    monitorId: monitor._id,
    resolvedAt: null,
  });

  if (existingIncident) {
    existingIncident.failureCount = monitor.consecutiveFailures;
    existingIncident.lastFailureAt = check.checkedAt;
    existingIncident.lastStatusCode = check.statusCode;
    existingIncident.lastError = check.error;

    await existingIncident.save();

    return existingIncident;
  }

  try {
    const incident = await Incident.create({
      monitorId: monitor._id,
      userId: monitor.userId,
      startedAt: check.checkedAt,
      failureCount: monitor.consecutiveFailures,
      lastFailureAt: check.checkedAt,
      lastStatusCode: check.statusCode,
      lastError: check.error,
    });

    console.log(`Incident created for monitor: ${monitor.name}`);

    return incident;
  } catch (error) {
    // Another process may have created the incident.
    if (error.code === 11000) {
      return Incident.findOne({
        monitorId: monitor._id,
        resolvedAt: null,
      });
    }

    throw error;
  }
};

export const resolveIncident = async (monitor, checkedAt) => {
  const incident = await Incident.findOne({
    monitorId: monitor._id,
    resolvedAt: null,
  });

  if (!incident) {
    return null;
  }

  incident.resolvedAt = checkedAt;

  incident.durationMs = Math.max(
    0,
    checkedAt.getTime() - incident.startedAt.getTime(),
  );

  await incident.save();

  console.log(`Incident resolved for monitor: ${monitor.name}`);

  return incident;
};
