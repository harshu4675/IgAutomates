import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import morgan from "morgan";
import mongoose from "mongoose";
import { fileURLToPath } from "url";
import mongoSanitize from "express-mongo-sanitize";

import connectDB from "./config/db.js";
import env from "./config/env.js";
import { generalLimiter } from "./middleware/rateLimiter.js";
import errorHandler from "./middleware/errorHandler.js";
import logger from "./utils/logger.js";

import authRoutes from "./routes/authRoutes.js";
import instagramRoutes from "./routes/instagramRoutes.js";
import campaignRoutes from "./routes/campaignRoutes.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";
import webhookRoutes from "./routes/webhookRoutes.js";

const app = express();

// Tests patch the models in-memory and must not open a real Mongo
// connection (which would keep the test process alive).
if (env.NODE_ENV !== "test") {
  connectDB();
}

app.set("trust proxy", 1);
// NOTE: "simple" (querystring) parser on purpose. The "extended" (qs)
  // parser uses allowDots, which turns Meta's ?hub.verify_token=… into
  // a nested hub.verify_token object and breaks webhook verification.
  // All API query params in this app are flat scalars.
  app.set("query parser", "simple");
app.disable("x-powered-by");

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  }),
);

// CORS allowlist: configured client, any localhost dev origin, and
// *.e2b.app preview hosts. (Previously `origin: "*"` combined with
// `credentials: true`, which browsers reject for credentialed requests.)
const allowedOrigins = new Set(
  [env.CLIENT_URL, "http://localhost:3000", "http://127.0.0.1:3000"].filter(
    Boolean,
  ),
);
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (allowedOrigins.has(origin)) return callback(null, true);
      if (/^https?:\/\/localhost(:\d+)?$/i.test(origin)) {
        return callback(null, true);
      }
      if (/^https:\/\/[a-z0-9-]+\.e2b\.app$/i.test(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: false,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

app.use(compression({ level: 6, threshold: 1024 }));

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Webhook routes mount BEFORE mongoSanitize on purpose: the sanitizer
// strips keys containing dots, which would delete Meta's
// hub.verify_token / hub.mode / hub.challenge query parameters.
app.use("/api/webhook", webhookRoutes);

// Guarded sanitization: never let a sanitize failure break a request.
const mongoSanitizeMiddleware = mongoSanitize();
app.use((req, res, next) => {
  try {
    mongoSanitizeMiddleware(req, res, next);
  } catch {
    next();
  }
});

if (env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "InstaFlow API is running",
    environment: env.NODE_ENV,
    database:
      mongoose.connection.readyState === 1 ? "connected" : "disconnected",
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "InstaFlow API v1.0",
  });
});

app.use("/api", generalLimiter);

app.use("/api/auth", authRoutes);
app.use("/api/instagram", instagramRoutes);
app.use("/api/campaigns", campaignRoutes);
app.use("/api/analytics", analyticsRoutes);

app.use("/api/*", (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
  });
});

app.use(errorHandler);

const PORT = env.PORT;

// Only bind a port when run directly (`node server.js` / npm start).
// Tests import `app` and bind their own ephemeral server.
const isDirectRun =
  process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];

let server = null;
if (isDirectRun) {
  server = app.listen(PORT, "0.0.0.0", () => {
    logger.info(`Server running in ${env.NODE_ENV} mode on port ${PORT}`);
    logger.info(
      `IG_VERIFY_TOKEN configured: ${env.IG_VERIFY_TOKEN ? "YES" : "NO"}`,
    );
  });

  process.on("unhandledRejection", (err) => {
    logger.error("Unhandled Rejection", err);
    if (env.NODE_ENV === "production") {
      server.close(() => process.exit(1));
    }
  });

  process.on("uncaughtException", (err) => {
    logger.error("Uncaught Exception", err);
    if (env.NODE_ENV === "production") {
      process.exit(1);
    }
  });

  process.on("SIGTERM", () => {
    logger.info("SIGTERM received, shutting down gracefully");
    server.close(() => process.exit(0));
  });
}

export default app;
