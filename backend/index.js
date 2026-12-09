const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const morgan = require("morgan");
const session = require("express-session");
const rateLimit = require("express-rate-limit");
const connectDB = require("./src/config/db");
const path = require("path");

const routes = require("./src/routes");
const { startEventNotificationJob } = require("./src/jobs/eventNotificationJob");
const { initChatNotificationListener } = require("./src/services/chatNotificationListener");
const { initSocket } = require("./src/utils/socket");

dotenv.config();

const app = express();

app.set("trust proxy", 1); // Trust the first proxy

// Security middleware
app.use(helmet()); // Sets various HTTP headers for security
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "*",
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
  }),
);

// Request limiting middleware
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 500, // Limit each IP to 500 requests per windowMs
  standardHeaders: true,
  message: "Too many requests from this IP, please try again later.",
});
// app.use(limiter);

// Logging middleware
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
} else {
  app.use(morgan("combined"));
}

// Request parsing middleware for Stripe webhook
// This handles the webhook route specially to preserve raw body
app.use((req, res, next) => {
  if (req.path === "/api/v1/subscription-webhook") {
    console.log("[WEBHOOK MIDDLEWARE] Processing webhook request");

    // Check if we're skipping verification (testing mode)
    if (process.env.SKIP_STRIPE_VERIFICATION === "true") {
      console.log(
        "[WEBHOOK MIDDLEWARE] ⚠️ Verification disabled - using JSON parser",
      );
      // In testing mode, parse as JSON for easier handling
      express.json({ limit: "25mb" })(req, res, next);
    } else {
      console.log(
        "[WEBHOOK MIDDLEWARE] Verification enabled - using raw parser",
      );
      // In production mode, use raw body for signature verification
      express.raw({ type: "application/json" })(req, res, next);
    }
  } else {
    // For all other routes, use JSON parser
    express.json({ limit: "25mb" })(req, res, next);
  }
});

app.use(express.urlencoded({ extended: true, limit: "25mb" }));
app.use(cookieParser());

// Session configuration
app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === "production",
      maxAge: 24 * 60 * 60 * 1000,
    },
  }),
);

// Serve static files from the "Uploads" directory
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Application routes
// Public demo (DEMO_MODE="true"): one-click sessions, chat stand-in, and the features it switches off.
const demo = require("./src/demo");
const { isAuthenticated } = require("./src/middleware/authMiddleware");

let readyPromise;
const ensureReady = () => {
  if (!readyPromise) {
    readyPromise = (async () => {
      await connectDB();
      await demo.startDemo();
    })();
  }
  return readyPromise;
};

if (process.env.VERCEL) {
  app.use(async (_req, _res, next) => {
    await ensureReady();
    next();
  });
}

app.use("/api/v1", demo.demoGuard);
app.use("/api/v1/demo", demo.demoRouter(isAuthenticated));
app.use("/api/v1", routes);

// Server startup function
const startServer = async () => {
  try {
    // Connect to MongoDB
    await connectDB();
    console.log("📦 Connected to MongoDB successfully");
    await demo.startDemo();

    startEventNotificationJob();
    // Push notifications for chat need real Firebase; the demo has none.
    if (process.env.DEMO_MODE !== "true") initChatNotificationListener();

    // Display security warning if verification is disabled
    if (process.env.SKIP_STRIPE_VERIFICATION === "true") {
      console.warn("\n⚠️  WARNING ⚠️");
      console.warn("Stripe webhook signature verification is DISABLED");
      console.warn("This should ONLY be used for local testing");
      console.warn(
        "NEVER deploy to production with SKIP_STRIPE_VERIFICATION=true\n",
      );
    }

    // Start server
    const PORT = process.env.PORT || 8080;
    const HOST = process.env.HOST || "0.0.0.0";

    const server = app.listen(PORT, HOST, () => {
      console.log(
        `✅ Server running on http://${HOST}:${PORT} in ${
          process.env.NODE_ENV || "development"
        } mode`,
      );
    });

    initSocket(server);

    server.on("error", (err) => {
      if (err.code === "EADDRINUSE") {
        console.error(`⚠️  Port ${PORT} is temporarily busy.`);
      } else {
        console.error("Server error:", err);
      }
    });
  } catch (error) {
    console.error("❌ Server initialization failed:", error.message);
    process.exit(1);
  }
};

// Handle unhandled promise rejections
process.on("unhandledRejection", (err) => {
  console.error("UNHANDLED REJECTION! Shutting down...");
  console.error(err);
  process.exit(1);
});

// Handle uncaught exceptions
process.on("uncaughtException", (err) => {
  console.error("UNCAUGHT EXCEPTION! Shutting down...");
  console.error(err);
  process.exit(1);
});

// Start server
if (!process.env.VERCEL) {
  startServer();
}

// For testing purposes
module.exports = app;
