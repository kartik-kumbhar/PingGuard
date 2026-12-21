import { sendEmail } from "./emailService.js";
import { createVerificationToken } from "../utils/verificationToken.js";

export const sendVerificationEmail = async ({
  userId,
  email,
  passwordHash,
}) => {
  const token = createVerificationToken({ userId, email, passwordHash });

  const baseUrl =
    process.env.SERVER_URL || `http://localhost:${process.env.PORT || 5000}`;

  const link = `${baseUrl}/api/auth/verify-email?token=${token}`;

  const subject = "Verify your PingGuard email";

  const text = `Welcome to PingGuard!

Verify your email by opening this link (valid for 24 hours):
${link}

If you didn't sign up, you can ignore this email.`;

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto">
      <h2>Verify your email</h2>
      <p>Click the button below to finish creating your PingGuard account. The link is valid for 24 hours.</p>
      <p style="margin:24px 0">
        <a href="${link}" style="background:#2563eb;color:#fff;padding:12px 20px;border-radius:6px;text-decoration:none">Verify email</a>
      </p>
      <p style="color:#6b7280;font-size:13px">If you didn't sign up, you can ignore this email.</p>
    </div>
  `;

  return sendEmail({ to: email, subject, text, html });
};
