import Incident from "../models/Incident.js";
import { sendEmail } from "./emailService.js";

const escapeHtml = (value = "") => {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });
};

const formatDuration = (milliseconds = 0) => {
  const totalSeconds = Math.floor(milliseconds / 1000);

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return `${hours}h ${minutes}m ${seconds}s`;
};

const sendOutageEmail = async (incident, monitor, user, recipient) => {
  const subject = `🚨 Website Down: ${monitor.name}`;

  const text = `
Hello,

PingGuard detected an outage.

Website: ${monitor.name}
URL: ${monitor.url}
Detected at: ${incident.startedAt.toISOString()}
HTTP status: ${incident.lastStatusCode ?? "Unavailable"}
Error: ${incident.lastError || "Unknown error"}

PingGuard is monitoring your website.
`;

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto">
      <h2 style="color:#dc2626">Website is DOWN</h2>
      <p>Hello,</p>
      <p>PingGuard detected an outage on your monitored website.</p>

      <table cellpadding="8" style="border-collapse:collapse">
        <tr>
          <td><b>Website</b></td>
          <td>${escapeHtml(monitor.name)}</td>
        </tr>
        <tr>
          <td><b>URL</b></td>
          <td>${escapeHtml(monitor.url)}</td>
        </tr>
        <tr>
          <td><b>Detected at</b></td>
          <td>${escapeHtml(incident.startedAt.toISOString())}</td>
        </tr>
        <tr>
          <td><b>HTTP status</b></td>
          <td>${escapeHtml(incident.lastStatusCode ?? "Unavailable")}</td>
        </tr>
        <tr>
          <td><b>Error</b></td>
          <td>${escapeHtml(incident.lastError || "Unknown error")}</td>
        </tr>
      </table>

      <p>PingGuard will continue monitoring this website.</p>
    </div>
  `;

  return sendEmail({
    to: recipient,
    subject,
    text,
    html,
  });
};

const sendRecoveryEmail = async (incident, monitor, recipient) => {
  const duration = formatDuration(incident.durationMs);

  const subject = `✅ Website Recovered: ${monitor.name}`;

  const text = `
Hello,

Good news! Your monitored website has recovered.

Website: ${monitor.name}
URL: ${monitor.url}
Outage started: ${incident.startedAt.toISOString()}
Recovered at: ${incident.resolvedAt.toISOString()}
Downtime duration: ${duration}

PingGuard is monitoring your website.
`;

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto">
      <h2 style="color:#16a34a">Website Recovered</h2>
      <p>Hello,</p>
      <p>Your monitored website is responding successfully again.</p>

      <table cellpadding="8" style="border-collapse:collapse">
        <tr>
          <td><b>Website</b></td>
          <td>${escapeHtml(monitor.name)}</td>
        </tr>
        <tr>
          <td><b>URL</b></td>
          <td>${escapeHtml(monitor.url)}</td>
        </tr>
        <tr>
          <td><b>Outage started</b></td>
          <td>${escapeHtml(incident.startedAt.toISOString())}</td>
        </tr>
        <tr>
          <td><b>Recovered at</b></td>
          <td>${escapeHtml(incident.resolvedAt.toISOString())}</td>
        </tr>
        <tr>
          <td><b>Downtime</b></td>
          <td>${escapeHtml(duration)}</td>
        </tr>
      </table>

      <p>Your website is now marked as UP in PingGuard.</p>
    </div>
  `;

  return sendEmail({
    to: recipient,
    subject,
    text,
    html,
  });
};

const MAX_EMAIL_ATTEMPTS = 5;

// Incidents we will never email (alerts off, missing user/monitor, no recipient)
// are flagged so they stop matching the query and cannot block newer incidents.
const markSkipped = (incident) =>
  Incident.updateOne({ _id: incident._id }, { $set: { emailSkipped: true } });

// Process notifications that have not yet been marked as sent.
export const sendPendingIncidentEmails = async () => {
  try {
    const incidents = await Incident.find({
      emailSkipped: { $ne: true },
      emailAttempts: { $not: { $gte: MAX_EMAIL_ATTEMPTS } },
      $or: [
        { outageEmailSentAt: null },
        {
          resolvedAt: { $ne: null },
          recoveryEmailSentAt: null,
        },
      ],
    })
      .sort({ startedAt: 1 })
      .limit(100)
      .populate("monitorId")
      .populate("userId");

    for (const incident of incidents) {
      try {
        const monitor = incident.monitorId;
        const user = incident.userId;

        if (!monitor || !user) {
          console.error(`Missing monitor or user for incident ${incident._id}`);
          await markSkipped(incident);
          continue;
        }

        if (user.emailEnabled === false) {
          await markSkipped(incident);
          continue;
        }

        const recipient = user.alertEmail || user.email;

        if (!recipient) {
          console.error(`No alert email configured for user ${user._id}`);
          await markSkipped(incident);
          continue;
        }

        // Send outage notification.
        if (!incident.outageEmailSentAt) {
          await sendOutageEmail(incident, monitor, user, recipient);

          incident.outageEmailSentAt = new Date();
          await incident.save();
        }

        // Send recovery notification only after the outage email.
        if (incident.resolvedAt && !incident.recoveryEmailSentAt) {
          await sendRecoveryEmail(incident, monitor, recipient);

          incident.recoveryEmailSentAt = new Date();
          await incident.save();
        }
      } catch (error) {
        console.error(
          `Incident email failed (${incident._id}):`,
          error.message,
        );

        // Stop retrying forever so failing incidents cannot starve the queue.
        await Incident.updateOne(
          { _id: incident._id },
          { $inc: { emailAttempts: 1 } },
        ).catch(() => {});
      }
    }
  } catch (error) {
    console.error("Pending incident email processing failed:", error.message);
  }
};
