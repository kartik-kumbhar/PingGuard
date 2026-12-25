import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import monitorRoutes from "./routes/monitorRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";
import { notFound, errorHandler } from "./middleware/errorMiddleware.js";

const app = express();

// Behind a reverse proxy (Render, Nginx...), trust it so rate limits use the real client IP.
if (process.env.TRUST_PROXY) {
  app.set(
    "trust proxy",
    Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY,
  );
}

// Security headers
app.use(helmet());

// CORS configuration
app.use(
  cors({
    origin: (process.env.CLIENT_URL || "http://localhost:5173").replace(
      /\/+$/,
      "",
    ),
  }),
);

// Parse JSON
app.use(express.json({ limit: "10kb" }));

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "PingGuard API is running",
  });
});

// Authentication rate limiter
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

// Only these auth routes are rate limited (not GET /auth/me).
// The limiters must come BEFORE the router, or they never run.
app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", authLimiter);
app.use("/api/auth/resend-verification", authLimiter);
app.use("/api/auth", authRoutes);

app.use("/api/monitors", monitorRoutes);
app.use("/api", analyticsRoutes);

// Error handling
app.use(notFound);
app.use(errorHandler);

export default app;
