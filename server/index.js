import "dotenv/config";
import app from "./app.js";
import connectDB from "./config/db.js";
import { startMonitorScheduler } from "./jobs/checker.js";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) {
      throw new Error("MONGODB_URI and JWT_SECRET are required");
    }

    await connectDB();

    const server = app.listen(PORT, () => {
      console.log(`PingGuard server running on port ${PORT}`);

      startMonitorScheduler();
    });

    // Keep connections open longer than the hosting proxy does,
    // so the proxy never reuses a connection Node already closed.
    server.keepAliveTimeout = 120 * 1000;
    server.headersTimeout = 125 * 1000;
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
