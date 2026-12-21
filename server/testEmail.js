import "dotenv/config";
import { sendEmail } from "./services/emailService.js";

const test = async () => {
  try {
    await sendEmail({
      to: process.env.SMTP_USER,
      subject: "PingGuard SMTP Test",
      text: "Your PingGuard email configuration is working.",
      html: "<h2>PingGuard email test successful!</h2>"
    });

    console.log("Email test successful.");
  } catch (error) {
    console.error("Email test failed:", error.message);
  }
};

test();