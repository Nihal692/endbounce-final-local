// routes/api.js
import express from "express";
import db from "../config/db.js";
import crypto from "crypto";

const router = express.Router();
const INTERNAL_API_BASE =
  process.env.INTERNAL_API_BASE || "https://bouncelessemail.com/api";

/* ---------------------------------------------
 *  Helpers
 * -------------------------------------------*/

// Require a logged-in session user (for API key management UI)
function requireSession(req, res, next) {
  const uid = req.session?.user?.id;
  if (!uid) return res.status(401).json({ error: "Unauthorized" });
  req.sessionUserId = uid;
  next();
}

// Extract API key from header for programmatic access
async function authApiKey(req, res, next) {
  const raw =
    req.get("x-api-key") ||
    (req.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();

  if (!raw) return res.status(401).json({ error: "API key required" });

  try {
    const [rows] = await db.query(
      "SELECT user_id FROM api_keys WHERE api_key = ? LIMIT 1",
      [raw]
    );
    if (!rows.length) return res.status(401).json({ error: "Invalid API key" });

    req.apiUserId = rows[0].user_id;
    return next();
  } catch (e) {
    console.error("authApiKey error:", e);
    return res.status(500).json({ error: "Server error validating API key" });
  }
}

// Small util
function isEmail(s = "") {
  return typeof s === "string" && s.includes("@") && s.indexOf("@") > 0;
}

/* ---------------------------------------------
 *  API Key Management (session-protected)
 *  UI/portal hits these; not for external clients.
 * -------------------------------------------*/

// 📩 GET /api/integrations/key
// Returns existing key for the logged-in user, or creates a new one.
router.get("/key", requireSession, async (req, res) => {
  const userId = req.sessionUserId;

  try {
    const [rows] = await db.query(
      "SELECT api_key FROM api_keys WHERE user_id = ? LIMIT 1",
      [userId]
    );
    if (rows.length > 0) {
      return res.json({ apiKey: rows[0].api_key });
    }

    const newKey = crypto.randomBytes(32).toString("hex");
    await db.query(
      "INSERT INTO api_keys (user_id, api_key, created_at) VALUES (?, ?, NOW())",
      [userId, newKey]
    );
    return res.json({ apiKey: newKey });
  } catch (err) {
    console.error("GET /key error:", err);
    res.status(500).json({ error: "Server error fetching API key" });
  }
});

// 🔁 POST /api/integrations/regenerate
// Rotates the key for the logged-in user.
router.post("/regenerate", requireSession, async (req, res) => {
  const userId = req.sessionUserId;
  const newKey = crypto.randomBytes(32).toString("hex");

  try {
    const [existing] = await db.query(
      "SELECT 1 FROM api_keys WHERE user_id=? LIMIT 1",
      [userId]
    );
    if (existing.length) {
      await db.query(
        "UPDATE api_keys SET api_key = ?, created_at = NOW() WHERE user_id = ?",
        [newKey, userId]
      );
    } else {
      await db.query(
        "INSERT INTO api_keys (user_id, api_key, created_at) VALUES (?, ?, NOW())",
        [userId, newKey]
      );
    }
    res.json({ apiKey: newKey });
  } catch (err) {
    console.error("POST /regenerate error:", err);
    res.status(500).json({ error: "Could not regenerate API key" });
  }
});

/* ---------------------------------------------
 *  Programmatic API (API key auth)
 *  Clients call these with X-API-Key or Bearer token
 * -------------------------------------------*/

// 📨 POST /api/integrations/v1/verify
// Body: { email: "a@b.com" } OR { emails: ["a@b.com","c@d.com", ...] }
router.post("/v1/verify", authApiKey, async (req, res) => {
  try {
    const userId = req.apiUserId;
    let { email, emails } = req.body || {};

    if (email && !emails) emails = [email];
    if (!Array.isArray(emails) || emails.length === 0) {
      return res
        .status(400)
        .json({ error: "Provide { email } or { emails: [...] }" });
    }

    // Normalize emails
    emails = [
      ...new Set(
        emails.map((e) =>
          String(e || "")
            .trim()
            .toLowerCase()
        )
      ),
    ].filter(isEmail);
    if (!emails.length)
      return res.status(400).json({ error: "No valid emails" });

    const single = emails.length === 1;
    const path = single
      ? "/verifier/email-verifier"
      : "/verifier/bulk-email-verifier";

    // Use Node 18+ global fetch
    const resp = await fetch(`${INTERNAL_API_BASE}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // Mark as "api" mode (normal verifier credits apply)
      // If you want API users to be billed differently, set a distinct mode and
      // handle it in verifier.js similar to "finder".
      body: JSON.stringify(
        single
          ? { email: emails[0], user_id: userId, mode: "api" }
          : { emails, user_id: userId, mode: "api" }
      ),
    });

    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data?.success) {
      return res
        .status(502)
        .json({ error: "Failed to queue verification", detail: data });
    }
    return res.json({
      request_id: data.request_id,
      total: data.total,
      chunks: data.chunks,
      message: "Queued",
    });
  } catch (err) {
    console.error("POST /v1/verify error:", err);
    res.status(500).json({ error: "Internal error" });
  }
});

// 📊 GET /api/integrations/v1/jobs/:requestId/status
router.get("/v1/jobs/:requestId/status", authApiKey, async (req, res) => {
  const userId = req.apiUserId;
  const { requestId } = req.params;
  try {
    const [rows] = await db.query(
      `SELECT file_name, request_id, total, processed, valid, invalid, risky, status, uploaded_at
         FROM verifier_files
        WHERE request_id=? AND user_id=?
        LIMIT 1`,
      [requestId, userId]
    );
    if (!rows.length) return res.status(404).json({ error: "Not found" });
    return res.json(rows[0]);
  } catch (e) {
    console.error("GET /v1/jobs/:requestId/status error:", e);
    return res.status(500).json({ error: "Internal error" });
  }
});

// 📥 GET /api/integrations/v1/jobs/:requestId/results
// Query: ?status=all|valid|invalid|risky&offset=0&limit=1000
router.get("/v1/jobs/:requestId/results", authApiKey, async (req, res) => {
  const userId = req.apiUserId;
  const { requestId } = req.params;
  const { status = "all", offset = 0, limit = 1000 } = req.query;
  const off = Number(offset) || 0;
  const lim = Math.min(Number(limit) || 1000, 5000);

  try {
    const [[own]] = await db.query(
      `SELECT status FROM verifier_files WHERE request_id=? AND user_id=? LIMIT 1`,
      [requestId, userId]
    );
    if (!own) return res.status(404).json({ error: "Not found" });

    // If you also want to block partials until complete, uncomment this:
    // if (own.status !== 'completed') return res.status(202).json({ partial: true, rows: [] });

    const byStatus = status === "all" ? "" : " AND ev.status = ?";
    const params =
      status === "all"
        ? [requestId, userId, off, lim]
        : [requestId, userId, status, off, lim];

    const [rows] = await db.query(
      `SELECT ev.email, ev.status, ev.reason, ev.score, ev.verified_at
         FROM email_verifications ev
         JOIN verifier_files vf ON vf.request_id = ev.request_id
        WHERE ev.request_id=? AND vf.user_id=? AND ev.smtp_checked=1${byStatus}
        ORDER BY ev.id ASC
        LIMIT ?,?`,
      params
    );

    return res.json({ rows, partial: own.status !== "completed" });
  } catch (e) {
    console.error("GET /v1/jobs/:requestId/results error:", e);
    return res.status(500).json({ error: "Internal error" });
  }
});

// (Optional) direct peek by email for the API user
// 🔎 GET /api/integrations/v1/peek?email=a@b.com
router.get("/v1/peek", authApiKey, async (req, res) => {
  const { email } = req.query;
  if (!isEmail(email)) return res.status(400).json({ error: "Invalid email" });

  try {
    // NOTE: This is not scoped by user_id because email_verifications is global per request.
    // If you want strict scoping, require a request_id param and join with verifier_files.
    const [rows] = await db.query(
      `SELECT email, status, reason, score, verified_at
         FROM email_verifications
        WHERE email=? AND smtp_checked=1
        ORDER BY id DESC
        LIMIT 1`,
      [String(email).toLowerCase()]
    );
    if (!rows.length) return res.json({ found: false });
    return res.json({ found: true, result: rows[0] });
  } catch (e) {
    console.error("GET /v1/peek error:", e);
    return res.status(500).json({ error: "Internal error" });
  }
});

export default router;
