import cors from "cors";
import express from "express";
import helmet from "helmet";
import { connectDB } from "./config/db.js";
import { clientOrigins, env, exposeErrors } from "./config/env.js";
import { protect } from "./middleware/auth.js";
import { errorHandler, notFound } from "./middleware/error.js";
import authRoutes from "./routes/auth.js";
import ticketRoutes from "./routes/tickets.js";
import userRoutes from "./routes/users.js";
import { HttpError } from "./utils/errors.js";

export function createApp() {
  const app = express();

  // Vercel and most hosts sit behind a proxy. Needed for correct client IPs in rate limiting.
  if (env.NODE_ENV === "production") app.set("trust proxy", 1);

  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
  app.use(cors({ origin: clientOrigins.length > 0 ? clientOrigins : true }));
  app.use(express.json({ limit: "100kb" }));

  // Liveness: does not touch the database.
  app.get("/", (_req, res) => {
    res.send("Help desk API is running");
  });

  // Everything below needs the database. Connection is cached between requests.
  app.use(async (_req, _res, next) => {
    try {
      await connectDB();
      next();
    } catch (error) {
      console.error("MongoDB connection error:", error);
      const reason = error instanceof Error ? error.message : "unknown error";
      next(new HttpError(503, exposeErrors ? `Database unavailable: ${reason}` : "Database unavailable"));
    }
  });

  // Readiness: only reachable when the database connection works.
  app.get("/health", (_req, res) => {
    res.json({ status: "ok", database: "connected" });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/tickets", protect, ticketRoutes);
  app.use("/api/users", protect, userRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
