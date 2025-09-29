// routes/finder.js
import express from "express";
import db from "../config/db.js";
import { logFeatureUsage } from "../utils/logFeature.js";

const router = express.Router();
const INTERNAL_API_BASE =
  process.env.INTERNAL_API_BASE || "http://localhost:8000/api";

// ---------- Helpers (inlined) ----------

// Fast DB peek (no blocking) for any verified row of this email
async function peekEmail(email) {
  const [rows] = await db.query(
    `SELECT email, status, reason, score, verified_at
       FROM email_verifications
      WHERE email=? AND smtp_checked=1
      ORDER BY id DESC
      LIMIT 1`,
    [String(email).toLowerCase()]
  );
  return rows.length ? rows[0] : null;
}

// Queue one email via Verifier single-email wrapper, flagged as finder
async function queueVerificationJob(email, userId) {
  // Skip queue if already verified valid
  const cached = await peekEmail(email);
  if (cached?.status === "valid")
    return { queued: false, alreadyVerified: true };

  const resp = await fetch(`${INTERNAL_API_BASE}/verifier/email-verifier`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Feature": "finder", // also checked server-side
    },
    body: JSON.stringify({
      email,
      user_id: userId,
      mode: "finder", // body flag (server checks this too)
      file_name: "Finder", // label in verifier_files
    }),
  });

  if (!resp.ok) {
    const text = await resp.text().catch(() => "");
    throw new Error(
      `Queue failed for ${email}: HTTP ${resp.status} ${text?.slice(0, 200)}`
    );
  }
  const data = await resp.json().catch(() => ({}));
  return { queued: true, request_id: data?.request_id || null };
}

// ---------- Routes ----------

router.get("/test", (req, res) => {
  res.send("✅ Finder route is working");
});

router.post("/find", async (req, res) => {
  try {
    const userId = req.body.userId || req.body.user_id;
    if (!userId) return res.status(400).json({ error: "User ID is required" });

    // Resolve admin (shared pool)
    const [userRows] = await db.query(
      "SELECT role, created_by FROM users WHERE id = ?",
      [userId]
    );
    if (!userRows.length)
      return res.status(404).json({ error: "User not found" });
    const role = userRows[0].role;
    const adminId = role === "admin" ? userId : userRows[0].created_by;

    // Ensure at least 5 credits available for Finder
    const [[cr]] = await db.query(
      "SELECT total_credits, used_credits FROM credits WHERE user_id=?",
      [adminId]
    );
    if (!cr) return res.status(403).json({ error: "Credits not set up" });
    const remaining = (cr.total_credits || 0) - (cr.used_credits || 0);
    if (remaining < 5) {
      return res
        .status(403)
        .json({ error: `Not enough credits. Need 5, available ${remaining}` });
    }

    // Inputs
    let { name, domain } = req.body;
    if (!name || !domain)
      return res.status(400).json({ error: "Name and domain required" });

    const parts = String(name).trim().split(/\s+/);
    const first = parts[0];
    const last = parts[parts.length - 1];
    if (!first || !last)
      return res.status(400).json({ error: "Provide full name" });

    domain = String(domain)
      .toLowerCase()
      .replace(/^mailto:/, "")
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .trim();

    const permutations = Array.from(
      new Set(generateTopologies(first, last, domain))
    );

    let foundEmail = null;
    let riskyCandidate = null;

    // Backoff plan (~45–60s worst case, returns early if found)
    const waits = [500, 1000, 2000, 4000, 6000];

    for (const email of permutations) {
      if (foundEmail || riskyCandidate) break;

      // Instant peek before queue
      const pre = await peekEmail(email);
      if (pre?.status === "valid") {
        foundEmail = email;
        break;
      }
      if (
        pre?.status === "risky" &&
        pre?.reason === "catch_all_domain" &&
        !riskyCandidate
      ) {
        riskyCandidate = email;
        break; // 👈 stop risky candidate
      }

      // Queue one verification in finder mode
      await queueVerificationJob(email, userId);

      // Poll using fast peek with backoff
      for (let i = 0; i < waits.length; i++) {
        const result = await peekEmail(email);
        if (result?.status === "valid") {
          foundEmail = email;
          break;
        }
        if (
          result?.status === "risky" &&
          result?.reason === "catch_all_domain" &&
          !riskyCandidate
        ) {
          riskyCandidate = email;
        }
        await new Promise((r) => setTimeout(r, waits[i]));
      }
      // ✅ if something was found, break out of outer loop as well
      if (foundEmail || riskyCandidate) break;
    }

    // 🔒 Charge a flat 5 credits (Finder only)
    await db.query(
      `UPDATE credits SET used_credits = used_credits + 5 WHERE user_id = ?`,
      [adminId]
    );
    await db.query(
      `INSERT INTO credit_usage_logs (admin_id, used_by, feature, credits_used, used_at)
       VALUES (?, ?, 'finder', 5, NOW())`,
      [adminId, userId]
    );

    if (foundEmail) {
      await db.query(
        `INSERT INTO finder_logs (user_id, name, domain, found_email, status, credits_used, created_at)
     VALUES (?, ?, ?, ?, 'found', 5, NOW())`,
        [userId, name, domain, foundEmail]
      );
      await logFeatureUsage(userId, "finder", `Found: ${foundEmail}`);
      return res.json({ found: true, email: foundEmail, confidence: "valid" });
    } else if (riskyCandidate) {
      await db.query(
        `INSERT INTO finder_logs (user_id, name, domain, found_email, status, credits_used, created_at)
     VALUES (?, ?, ?, ?, 'catch_all', 5, NOW())`,
        [userId, name, domain, riskyCandidate]
      );
      await logFeatureUsage(
        userId,
        "finder",
        `Catch-all domain. Suggested: ${riskyCandidate}`
      );
      return res.json({
        found: true,
        email: riskyCandidate,
        confidence: "risky",
        message:
          "This domain is catch-all. The mailbox may exist, but we cannot guarantee it.",
      });
    } else {
      await db.query(
        `INSERT INTO finder_logs (user_id, name, domain, found_email, status, credits_used, created_at)
         VALUES (?, ?, ?, '', 'not_found', 5, NOW())`,
        [userId, name, domain]
      );
      await logFeatureUsage(
        userId,
        "finder",
        `No valid email found for domain: ${domain}`
      );
      return res.json({
        found: false,
        message: "Employee not a part of that company.",
      });
    }
  } catch (err) {
    console.error("🔥 Finder route error:", err);
    return res
      .status(500)
      .json({ error: "Internal server error", details: err.message });
  }
});

function generateTopologies(first, last, domain) {
  const f = first.toLowerCase();
  const l = last.toLowerCase();
  const fi = f[0];
  const li = l[0];
  const d = domain.toLowerCase().replace(/^https?:\/\/|^www\./, "");

  return [
    `${f}.${l}@${d}`,
    `${f}@${d}`,
    `${l}@${d}`,
    `${f}${l}@${d}`,
    `${fi}${l}@${d}`,
    `${fi}.${l}@${d}`,
    `${fi}${li}@${d}`,
    `${f}.${li}@${d}`,
    `${l}${f}@${d}`,
    `${l}.${f}@${d}`,
    `${l}${fi}@${d}`,
    `${l}.${fi}@${d}`,
    `${li}${f}@${d}`,
    `${li}.${f}@${d}`,
    `${li}.${li}@${d}`,
    `${f}-${l}@${d}`,
    `${fi}-${l}@${d}`,
    `${f}-${li}@${d}`,
    `${fi}-${li}@${d}`,
    `${l}-${f}@${d}`,
    `${l}-${fi}@${d}`,
    `${li}-${fi}@${d}`,
    `${li}-${f}@${d}`,
    `${f}_${l}@${d}`,
    `${fi}_${l}@${d}`,
    `${f}_${li}@${d}`,
    `${fi}_${li}@${d}`,
    `${l}_${f}@${d}`,
    `${l}_${fi}@${d}`,
    `${li}_${f}@${d}`,
    `${li}_${li}@${d}`,
  ];
}

router.get("/history/:userId", async (req, res) => {
  const userId = req.params.userId;
  try {
    const [rows] = await db.query(
      `SELECT name, domain, found_email, created_at
         FROM finder_logs
        WHERE user_id = ?
        ORDER BY created_at DESC
        LIMIT 3`,
      [userId]
    );
    res.json({ success: true, history: rows });
  } catch (err) {
    console.error("❌ Finder history fetch failed:", err);
    res.status(500).json({ success: false, error: "Failed to fetch history" });
  }
});

export default router;
