require("dotenv").config();

const express = require("express");
const cors = require("cors");

const db = require("./config/db");
const requestRoutes = require("./routes/requestRoutes");
const userRoutes = require("./routes/userRoutes");
const bookRoutes = require("./routes/bookRoutes");

const app = express();

// Read configured browser origins and always include the origins used by
// Capacitor's Android WebView (androidScheme: "https").
const configuredOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",").map((origin) => origin.trim()).filter(Boolean)
  : [
      "http://localhost:5173",
      "http://127.0.0.1:5173",
      "http://localhost:3000",
    ];

const allowedOrigins = [
  ...configuredOrigins,
  "capacitor://localhost",
  "https://localhost",
  "http://localhost",
];

const isAllowedOrigin = (origin) => {
  if (allowedOrigins.includes(origin)) return true;

  // Support explicitly configured preview patterns such as
  // https://*.vercel.app without accepting arbitrary origins.
  return allowedOrigins.some((allowed) => {
    const wildcardMatch = allowed.match(/^(https?):\/\/\*\.([^/]+)$/);
    if (!wildcardMatch) return false;

    try {
      const candidate = new URL(origin);
      const [, protocol, domain] = wildcardMatch;
      return (
        candidate.protocol === `${protocol}:` &&
        candidate.hostname.endsWith(`.${domain}`) &&
        candidate.hostname !== domain &&
        candidate.port === ""
      );
    } catch {
      return false;
    }
  });
};

app.use(
  cors({
    origin: (origin, callback) => {
      // Requests without an Origin header (for example health checks and
      // server-to-server calls) are not subject to browser CORS enforcement.
      if (!origin) return callback(null, true);

      // Keep local development convenient, but never bypass the allow-list
      // in production.
      if (process.env.NODE_ENV !== "production") {
        return callback(null, true);
      }

      if (isAllowedOrigin(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Origin not allowed by CORS"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
  })
);

app.use(express.json());

// Health Check Endpoint (Render requirement)
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    service: "shelfshare-api",
    timestamp: new Date().toISOString(),
  });
});

// Root Welcome Endpoint
app.get("/", (req, res) => {
  res.send("🚀 ShelfShare Backend is Running!");
});

// API Routes
app.use("/api/users", userRoutes);
app.use("/api/books", bookRoutes);
app.use("/api/requests", requestRoutes);

// Safe Production Error Handler
app.use((err, req, res, next) => {
  if (err.message === "Origin not allowed by CORS") {
    return res.status(403).json({
      success: false,
      message: "This origin is not allowed to access ShelfShare.",
    });
  }

  console.error("Unhandled Server Error:", err);
  res.status(err.status || 500).json({
    success: false,
    message:
      process.env.NODE_ENV === "production"
        ? "Internal Server Error"
        : err.message,
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 ShelfShare server running on port ${PORT}`);
});
