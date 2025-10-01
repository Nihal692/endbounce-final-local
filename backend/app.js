import express from "express";
import cors from "cors";
import session from "express-session";
import { fileURLToPath } from "url";
import path from "path";
import authRoutes from "./routes/auth.js";
import creditsRoutes from "./routes/credits.js";
import adminRoutes from "./routes/admin.js";
import cleanerRoutes from "./routes/cleaner.js";
import settingsRoutes from "./routes/settings.js";
import paymentsRoutes from "./routes/payments.js";
import helpdeskRoutes from "./routes/helpdesk.js";
import superadminRoutes from "./routes/superadmin.js";
import verifierRoutes from "./routes/verifier.js";
import apiRoutes from "./routes/api.js";
import finderRoutes from "./routes/finder.js";
import statsRoutes from "./routes/stats.js";
import twoFARoutes from "./routes/2fa.js";
// import gmailRoutes from './routes/gmail.js'; // ❌ remove if you don't use it
import ticketsRoutes from "./routes/tickets.js";
import superadminTicketsRoutes from "./routes/superadminTickets.js";
import { initOtpQueue } from "./queue/otpPublisher.js";
import requireAuth from "./middleware/requireAuth.js";
import { requireRole } from "./middleware/authMiddleware.js";

const app = express();
const BODY_LIMIT = process.env.BODY_LIMIT_MB
  ? `${process.env.BODY_LIMIT_MB}mb`
  : "100mb";

// ESM __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 🔎 Log every request (temp)
app.use((req, _res, next) => {
  console.log("[REQ]", req.method, req.originalUrl);
  next();
});

// Static
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use(
  "/uploads",
  express.static(path.join(__dirname, "uploads/cleaner_files"))
);
app.use(
  "/uploads/helpdesk_files",
  express.static(path.join(__dirname, "uploads/helpdesk_files"))
);
app.use(
  "/uploads/ticket_attachments",
  express.static(path.join(__dirname, "uploads/ticket_attachments"))
);
app.use(
  "/uploads/ticket_replies",
  express.static(path.join(__dirname, "uploads/ticket_replies"))
);

// CORS & parsers
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173", // ✅ safe default for dev
    credentials: true,
  })
);
app.use(express.json({ limit: BODY_LIMIT }));
app.use(express.urlencoded({ extended: true, limit: BODY_LIMIT }));

app.set("trust proxy", 1);

// Session
app.use(
  session({
    name: "connect.sid",
    secret: process.env.SESSION_SECRET || "dev_change_me",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: false, // dev: false (true only on HTTPS prod)
      sameSite: "lax", // dev-friendly
      maxAge: 2 * 60 * 60 * 1000,
    },
  })
);

// ✅ Put these BEFORE router mounts
app.get("/api/_health", (_req, res) => res.json({ ok: true }));

// Routers
app.use(
  "/api/auth",
  (req, _res, next) => {
    console.log("[ROUTER /api/auth] entering");
    next();
  },
  authRoutes
);
app.use("/api/credits", requireAuth, creditsRoutes);
app.use("/api/cleaner", requireAuth, cleanerRoutes);
app.use("/api/admin", requireAuth, requireRole("admin"), adminRoutes);
app.use("/api/settings", requireAuth, settingsRoutes);
app.use("/api/payments", requireAuth, paymentsRoutes);
app.use("/api/helpdesk", requireAuth, helpdeskRoutes);
app.use("/api/integrations", requireAuth, apiRoutes);
app.use(
  "/api/superadmin",
  requireAuth,
  requireRole("superadmin"),
  superadminRoutes
);
app.use("/api/verifier", requireAuth, verifierRoutes);
app.use("/api/finder", requireAuth, finderRoutes);
app.use("/api/stats", requireAuth, statsRoutes);
app.use("/api/2fa", requireAuth, twoFARoutes);
// app.use('/api', gmailRoutes);
app.use(
  "/api/superadmin",
  requireAuth,
  requireRole("superadmin"),
  superadminRoutes
);
app.use(
  "/api/superadmin",
  requireAuth,
  requireRole("superadmin"),
  superadminTicketsRoutes
);

// Payload-too-large handler (not a catch-all 404)
app.use((err, _req, res, next) => {
  if (err && err.type === "entity.too.large") {
    return res
      .status(413)
      .json({ error: "PayloadTooLarge", maxAllowed: BODY_LIMIT });
  }
  next(err);
});

// ✅ Initialize OTP queue
initOtpQueue().catch((err) => {
  console.error("❌ Failed to init RabbitMQ:", err);
});

export default app;
