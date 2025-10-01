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
    let confidence = null;

    // 🔽 Queue all 32 permutations at once in finder mode
    const resp = await fetch(
      `${INTERNAL_API_BASE}/verifier/bulk-email-verifier`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Feature": "finder",
        },
        body: JSON.stringify({
          emails: permutations,
          user_id: userId,
          mode: "finder", // so verifier deducts 5 credits flat
          file_name: "Finder", // shows up in verifier_files
        }),
      }
    );

    if (!resp.ok) {
      const text = await resp.text().catch(() => "");
      throw new Error(
        `Bulk queue failed: ${resp.status} ${text?.slice(0, 200)}`
      );
    }

    const { request_id } = await resp.json();

    while (true) {
      // 🔍 Check if any valid email is ready
      const [validRows] = await db.query(
        `SELECT email FROM email_verifications
       WHERE request_id=? AND smtp_checked=1 AND status='valid'
       ORDER BY id ASC LIMIT 1`,
        [request_id]
      );
      if (validRows.length) {
        foundEmail = validRows[0].email;
        confidence = "valid";
        break;
      }

      // 🔍 If no valid, check risky (catch-all)
      const [riskyRows] = await db.query(
        `SELECT email FROM email_verifications
       WHERE request_id=? AND smtp_checked=1 AND status='risky'
       ORDER BY id ASC LIMIT 1`,
        [request_id]
      );
      if (riskyRows.length) {
        riskyCandidate = riskyRows[0].email;
        confidence = "risky";
        break;
      }

      // 🟡 Check if all chunks for this request are finished
      const [[rem]] = await db.query(
        `SELECT COUNT(*) AS pending
       FROM verification_chunks
      WHERE request_id=? AND status IN ('queued','running')`,
        [request_id]
      );

      if (rem.pending === 0) {
        // ✅ One final check after all chunks completed
        const [finalValid] = await db.query(
          `SELECT email FROM email_verifications
     WHERE request_id=? AND smtp_checked=1 AND status='valid'
     ORDER BY id ASC LIMIT 1`,
          [request_id]
        );
        if (finalValid.length) {
          foundEmail = finalValid[0].email;
          confidence = "valid";
          break;
        }

        const [finalRisky] = await db.query(
          `SELECT email FROM email_verifications
     WHERE request_id=? AND smtp_checked=1 AND status='risky'
     ORDER BY id ASC LIMIT 1`,
          [request_id]
        );
        if (finalRisky.length) {
          riskyCandidate = finalRisky[0].email;
          confidence = "risky";
          break;
        }

        // 🟡 Extra safeguard: wait 1s and re-check once more
        await new Promise((r) => setTimeout(r, 1000));

        const [extraValid] = await db.query(
          `SELECT email FROM email_verifications
     WHERE request_id=? AND smtp_checked=1 AND status='valid'
     ORDER BY id ASC LIMIT 1`,
          [request_id]
        );
        if (extraValid.length) {
          foundEmail = extraValid[0].email;
          confidence = "valid";
        } else {
          const [extraRisky] = await db.query(
            `SELECT email FROM email_verifications
       WHERE request_id=? AND smtp_checked=1 AND status='risky'
       ORDER BY id ASC LIMIT 1`,
            [request_id]
          );
          if (extraRisky.length) {
            riskyCandidate = extraRisky[0].email;
            confidence = "risky";
          }
        }
        break; // ✅ exit loop only after final + extra re-check
      }

      // Wait 500ms before polling again
      await new Promise((r) => setTimeout(r, 500));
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
