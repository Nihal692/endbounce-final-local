// 📂 routes/verifier.js  (MLHV version)
import express from "express";
import amqp from "amqplib";
import db from "../config/db.js";
import config from "../config/config.js";
import multer from "multer";
import fs from "fs";

const router = express.Router();

// ---- helpers -------------------------------------------------
function makeRequestId(prefix = "vrf") {
  const ts = new Date()
    .toISOString()
    .replace(/[-:.TZ]/g, "")
    .slice(0, 14);
  const rnd = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${ts}_${rnd}`;
}
function isEmail(s) {
  return typeof s === "string" && s.includes("@");
}

// --- AMQP singleton (confirm channel + auto reassert) ---
let amqpConn = null;
let amqpChannel = null;

async function createChannel(conn) {
  const ch = await conn.createConfirmChannel();
  ch.on("close", () => console.error("AMQP channel closed."));
  ch.on("error", (err) =>
    console.error("AMQP channel error:", err?.message || err)
  );
  await ch.assertQueue(config.queueName, { durable: true });
  console.log(`✅ AMQP ready. Queue asserted: ${config.queueName}`);
  return ch;
}

async function connectAMQP() {
  try {
    amqpConn = await amqp.connect(config.rabbitMQ, { heartbeat: 30 });
    amqpConn.on("close", () => {
      console.error("AMQP connection closed. Reconnecting in 2s...");
      amqpConn = null;
      amqpChannel = null;
      setTimeout(connectAMQP, 2000);
    });
    amqpConn.on("error", (err) =>
      console.error("AMQP conn error:", err?.message || err)
    );
    amqpChannel = await createChannel(amqpConn);
  } catch (err) {
    console.error("❌ AMQP connect error:", err?.message || err);
    amqpConn = null;
    amqpChannel = null;
    setTimeout(connectAMQP, 2000);
  }
}
connectAMQP();

function ensureChannel() {
  if (!amqpChannel) throw new Error("AMQP channel not ready");
  return amqpChannel;
}

// --- ingest tunables + tiny retry helper (add this) ---
const UPSERT_SLICE = parseInt(process.env.INGEST_SLICE || "200"); // rows per VALUES(...) batch
const TX_MAX_RETRIES = parseInt(process.env.INGEST_RETRIES || "3");

async function withRetry(fn) {
  let attempt = 0;
  for (;;) {
    try {
      return await fn();
    } catch (e) {
      const deadlock =
        e?.code === "ER_LOCK_DEADLOCK" || e?.code === "ER_LOCK_WAIT_TIMEOUT";
      if (!deadlock || ++attempt >= TX_MAX_RETRIES) throw e;
      await new Promise((r) => setTimeout(r, 150 * attempt)); // tiny backoff
    }
  }
}
// ===================================================================
// MLHV CORE ENDPOINTS
// ===================================================================

// ---- Extracted handler used by /batch and legacy wrappers ----
async function batchHandler(req, res, next) {
  const { emails = [], user_id, file_name, chunk_size } = req.body;

  if (
    !Array.isArray(emails) ||
    !emails.length ||
    !user_id ||
    isNaN(Number(user_id))
  ) {
    return res.status(400).json({ success: false, message: "Invalid body" });
  }
  const validEmails = [
    ...new Set(emails.map((e) => (e || "").trim().toLowerCase())),
  ].filter(isEmail);
  if (!validEmails.length)
    return res.status(400).json({ success: false, message: "No valid emails" });

  try {
    ensureChannel();
  } catch {
    return res.status(503).json({ success: false, message: "Queue not ready" });
  }

  // detect 'finder' mode via body or header
  const isFinder =
    String(req.body.mode || "").toLowerCase() === "finder" ||
    String(req.get("x-feature") || "").toLowerCase() === "finder";

  const request_id = makeRequestId("vrf");
  const size = Math.min(Math.max(Number(chunk_size) || 100, 50), 300);

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // find admin (shared credit pool owner)
    const [[u]] = await conn.query(
      "SELECT role, created_by FROM users WHERE id=?",
      [user_id]
    );
    if (!u) {
      await conn.rollback();
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }
    const admin_id = u.role === "admin" ? user_id : u.created_by;

    // credits: normal holds for regular verifier jobs; SKIP for finder mode
    if (!isFinder) {
      const [[cr]] = await conn.query(
        "SELECT total_credits, used_credits FROM credits WHERE user_id=? FOR UPDATE",
        [admin_id]
      );
      if (!cr) {
        await conn.rollback();
        return res
          .status(403)
          .json({ success: false, message: "Credits not set up" });
      }
      const remaining = cr.total_credits - cr.used_credits;

      // 🚨 hard guard: block if no credits or not enough for this batch
      if (remaining <= 0 || validEmails.length > remaining) {
        await conn.rollback();
        return res.status(403).json({
          success: false,
          message: `Not enough credits. Needed ${validEmails.length}, available ${remaining}`,
        });
      }
      await conn.query(
        `INSERT INTO credit_holds (admin_id, user_id, request_id, feature, units_held)
     VALUES (?,?,?,?,?)`,
        [admin_id, user_id, request_id, "verifier", validEmails.length]
      );
    }

    // job header
    await conn.query(
      `INSERT INTO verifier_files (user_id, file_name, stored_file_name, request_id, total, status)
   VALUES (?,?,?,?,?, 'queued')`,
      [
        user_id,
        file_name || (isFinder ? "Finder" : "API Batch"),
        file_name || (isFinder ? "Finder" : "API Batch"),
        request_id,
        validEmails.length,
      ]
    );

    // placeholders for progress (smtp_checked=0)
    const values = validEmails.map((e) => [user_id, e, "risky", 0, request_id]);
    await conn.query(
      `INSERT INTO email_verifications (user_id, email, status, smtp_checked, request_id) VALUES ?`,
      [values]
    );

    // chunk rows + publish messages
    let chunk_id = 0;
    const chunks = [];
    for (let i = 0; i < validEmails.length; i += size) {
      const start = i,
        end = Math.min(i + size, validEmails.length);
      ++chunk_id;
      await conn.query(
        `INSERT INTO verification_chunks (request_id, chunk_id, start_index, end_index)
         VALUES (?,?,?,?)`,
        [request_id, chunk_id, start, end]
      );
      chunks.push({
        request_id,
        chunk_id,
        items: validEmails.slice(start, end),
        user_id,
      });
    }

    await conn.commit();

    // 🔽 Finder mode: deduct fixed 5 credits immediately
    if (isFinder) {
      await db.query(
        `UPDATE credits
       SET used_credits = used_credits + 5
     WHERE user_id = ?`,
        [admin_id]
      );

      await db.query(
        `INSERT INTO credit_usage_logs (admin_id, used_by, feature, credits_used, used_at, request_id)
     VALUES (?,?, 'finder', 5, NOW(), ?)`,
        [admin_id, user_id, request_id]
      );
    }

    // publish after commit with confirms
    const ch = ensureChannel();
    for (const msg of chunks) {
      const ok = ch.sendToQueue(
        config.queueName,
        Buffer.from(JSON.stringify(msg)),
        { persistent: true }
      );
      if (!ok) await new Promise((r) => setTimeout(r, 10));
    }
    await ch.waitForConfirms();
    console.log(
      `[BATCH] ${request_id}: published ${chunks.length} chunks to ${config.queueName}`
    );

    return res.json({
      success: true,
      request_id,
      total: validEmails.length,
      chunks: chunks.length,
    });
  } catch (e) {
    await conn.rollback();
    console.error("❌ /batch error:", e);
    return res
      .status(500)
      .json({ success: false, message: "Failed to create batch" });
  } finally {
    conn.release();
  }
}

// Bind /batch to the extracted handler
router.post("/batch", batchHandler);

/**
 * Workers call this to return results of one chunk
 * POST /api/verifier/ingest
 * Body: { request_id, chunk_id, results: [{email,status,reason,mx_vendor,score,meta?}], elapsed_ms? }
 */
function checkWorkerAuth(req, res, next) {
  const key = req.header("X-Worker-Key");
  if (!key || key !== process.env.WORKER_SHARED_KEY) {
    return res.status(401).json({ message: "Unauthorized worker" });
  }
  next();
}

// router.post("/ingest", checkWorkerAuth, async (req, res) => {
//   const { request_id, chunk_id, results } = req.body;

//   const cId = Number(chunk_id);
//   if (
//     !request_id ||
//     !Number.isInteger(cId) ||
//     cId <= 0 ||
//     !Array.isArray(results)
//   ) {
//     return res.status(400).json({ message: "Bad payload" });
//   }

//   const ALLOWED = new Set(["valid", "invalid", "risky", "pending"]);
//   const safeResults = results.map((r) => {
//     const st = String(r.status || "").toLowerCase();
//     return {
//       email: r.email,
//       status: ALLOWED.has(st) ? st : "risky",
//       reason: r.reason || null,
//       mx_vendor: r.mx_vendor || null,
//       score: Number.isFinite(r.score) ? r.score : null,
//     };
//   });

//   // 1) Lock-free heavy upsert in small slices (autocommit).
//   if (safeResults.length) {
//     for (let i = 0; i < safeResults.length; i += UPSERT_SLICE) {
//       const slice = safeResults.slice(i, i + UPSERT_SLICE);
//       const vals = slice.map((r) => [
//         request_id,
//         r.email,
//         r.status,
//         r.reason,
//         r.mx_vendor, // saved into mx_records column
//         r.score,
//         1,
//       ]);
//       await db.query(
//         `INSERT INTO email_verifications
//            (request_id, email, status, reason, mx_records, score, smtp_checked)
//          VALUES ?
//          ON DUPLICATE KEY UPDATE
//            status=VALUES(status),
//            reason=VALUES(reason),
//            mx_records=VALUES(mx_records),
//            score=VALUES(score),
//            smtp_checked=1,
//            verified_at=NOW()`,
//         [vals]
//       );
//     }
//   }

//   // 2) Tiny transaction (with retry) only for chunk status, counters, and credits.
//   await withRetry(async () => {
//     const conn = await db.getConnection();
//     try {
//       await conn.beginTransaction();

//       // mark running if needed, then done
//       await conn.query(
//         `UPDATE verification_chunks
//             SET status = CASE WHEN status='queued' THEN 'running' ELSE status END
//           WHERE request_id=? AND chunk_id=?`,
//         [request_id, cId]
//       );

//       await conn.query(
//         `UPDATE verification_chunks SET status='done' WHERE request_id=? AND chunk_id=?`,
//         [request_id, cId]
//       );

//       // counters
//       const counts = safeResults.reduce((a, r) => {
//         a[r.status] = (a[r.status] || 0) + 1;
//         return a;
//       }, {});
//       const processed = safeResults.length;

//       await conn.query(
//         `UPDATE verifier_files vf
//      JOIN (
//        SELECT request_id,
//               COUNT(*) AS processed,
//               SUM(status='valid')   AS valid,
//               SUM(status='invalid') AS invalid,
//               SUM(status='risky')   AS risky
//        FROM email_verifications
//        WHERE request_id=? AND smtp_checked=1
//      ) agg ON vf.request_id = agg.request_id
//    SET vf.processed = agg.processed,
//        vf.valid     = agg.valid,
//        vf.invalid   = agg.invalid,
//        vf.risky     = agg.risky,
//        vf.status = IF(vf.status='queued','running',vf.status)`,
//         [request_id]
//       );

//       // credits release + usage log
//       const [[hold]] = await conn.query(
//         `SELECT admin_id, user_id FROM credit_holds WHERE request_id=? FOR UPDATE`,
//         [request_id]
//       );
//       if (hold && processed > 0) {
//         await conn.query(
//           `INSERT INTO credit_usage_logs (admin_id, used_by, feature, credits_used, used_at, request_id)
//            VALUES (?,?, 'verifier', ?, NOW(), ?)`,
//           [hold.admin_id, hold.user_id, processed, request_id]
//         );
//         await conn.query(
//           `UPDATE credit_holds SET units_released = units_released + ? WHERE request_id=?`,
//           [processed, request_id]
//         );
//         // 🔴 THIS IS MISSING: actually deduct credits
//         await conn.query(
//           `UPDATE credits
//        SET used_credits = used_credits + ?
//      WHERE user_id = ?`,
//           [processed, hold.admin_id]
//         );
//       }

//       // finalize job if all chunks finished
//       const [[rem]] = await conn.query(
//         `SELECT COUNT(*) AS pending
//            FROM verification_chunks
//           WHERE request_id=? AND status IN ('queued','running')`,
//         [request_id]
//       );
//       if (rem.pending === 0) {
//         await conn.query(
//           `UPDATE verifier_files
//               SET status='completed'
//             WHERE request_id=? AND status <> 'cancelled'`,
//           [request_id]
//         );
//       }

//       await conn.commit();
//       conn.release();
//     } catch (e) {
//       await conn.rollback();
//       conn.release();
//       throw e;
//     }
//   });

//   res.json({ ok: true });
// });

/**
 * GET /api/verifier/job/:requestId/status
 */
router.get("/job/:requestId/status", async (req, res) => {
  const { requestId } = req.params;
  const [rows] = await db.query(
    `SELECT file_name, total, processed, valid, invalid, risky, status
     FROM verifier_files WHERE request_id=? LIMIT 1`,
    [requestId]
  );
  if (!rows.length) return res.status(404).json({ message: "Not found" });
  res.json(rows[0]);
});

/**
 * GET /api/verifier/job/:requestId/results
 */
router.get("/job/:requestId/results", async (req, res) => {
  const { requestId } = req.params;
  const { status = "all", offset = 0, limit = 1000 } = req.query;
  const off = Number(offset) || 0;
  const lim = Math.min(Number(limit) || 1000, 5000);

  // OPTIONAL HARD GUARD: don’t serve results until done.
  // Comment this block out if you want partials while running.
  const [[job]] = await db.query(
    `SELECT status FROM verifier_files WHERE request_id=? LIMIT 1`,
    [requestId]
  );
  if (!job) return res.status(404).json({ message: "Not found" });
  if (job.status !== "completed") {
    return res.status(202).json({ partial: true, rows: [] });
  }

  // Always exclude placeholders; only return rows that the worker actually verified.
  const byStatus = status === "all" ? "" : " AND status = ?";
  const params =
    status === "all" ? [requestId, off, lim] : [requestId, status, off, lim];

  const [rows] = await db.query(
    `SELECT email, status, reason, score, verified_at
       FROM email_verifications
      WHERE request_id=? AND smtp_checked = 1${byStatus}
      ORDER BY id ASC
      LIMIT ?,?`,
    params
  );

  res.json(rows);
});

/**
 * POST /api/verifier/job/:requestId/cancel
 */
router.post("/job/:requestId/cancel", async (req, res) => {
  const { requestId } = req.params;
  await db.query(
    `UPDATE verification_chunks SET status='cancelled' WHERE request_id=? AND status IN ('queued','running')`,
    [requestId]
  );
  await db.query(
    `UPDATE verifier_files SET status='cancelled' WHERE request_id=?`,
    [requestId]
  );
  res.json({ ok: true });
});

// CSV export
router.get("/job/:requestId/export.csv", async (req, res) => {
  const { requestId } = req.params;
  res.setHeader("Content-Type", "text/csv");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${requestId}.csv"`
  );

  const [rows] = await db.query(
    `SELECT email, status, COALESCE(reason,'') AS reason, COALESCE(score,'') AS score
   FROM email_verifications
   WHERE request_id=? AND smtp_checked=1
   ORDER BY id ASC`,
    [requestId]
  );

  res.write("email,status,reason,score\n");
  for (const r of rows)
    res.write(`${r.email},${r.status},${r.reason},${r.score}\n`);
  res.end();
});

// ===================================================================
// OPTIONAL: thin wrappers (now call the handler directly)
// ===================================================================
router.post("/email-verifier", (req, res, next) => {
  const { email, user_id, mode } = req.body;
  if (!isEmail(email) || !user_id)
    return res.status(400).json({ success: false, message: "Invalid body" });
  req.body = {
    emails: [email],
    user_id,
    mode, // <- carry through (e.g., 'finder')
    file_name: mode === "finder" ? "Finder" : "Single API",
  };
  return batchHandler(req, res, next);
});

router.post("/bulk-email-verifier", (req, res, next) => {
  const { emails, user_id, mode } = req.body;
  if (!Array.isArray(emails) || !emails.length || !user_id)
    return res.status(400).json({ success: false, message: "Invalid body" });
  req.body = {
    emails,
    user_id,
    mode, // <- carry through
    file_name: mode === "finder" ? "Finder Bulk" : "Bulk API",
  };
  return batchHandler(req, res, next);
});

// ===================================================================
// EXISTING: upload + admin listing (unchanged)
// ===================================================================
const uploadDir = "./uploads/verifier_files";
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}-${
      file.originalname
    }`;
    cb(null, uniqueName);
  },
});
const upload = multer({ storage });

router.post(
  "/upload-verifier-file",
  upload.single("file"),
  async (req, res) => {
    const userId = req.session?.user?.id;
    if (!userId)
      return res.status(401).json({ success: false, error: "Unauthorized" });

    const originalName = req.file.originalname;
    const storedName = req.file.filename;

    try {
      // ✅ Only save the file to disk, do NOT insert into verifier_files here
      res.json({
        success: true,
        message: "File uploaded for verification",
        file: { originalName, storedName },
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ success: false, error: "File handling failed" });
    }
  }
);

router.get("/superadmin/verifier-files", async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT vf.*, u.first_name, u.last_name, u.email, u.company
FROM verifier_files vf
JOIN users u ON vf.user_id = u.id
ORDER BY vf.uploaded_at DESC
    `);

    // add file_size from disk
    const files = rows.map((r) => {
      const path = `./uploads/verifier_files/${r.stored_file_name}`;
      try {
        const stats = fs.statSync(path);
        r.file_size = stats.size; // bytes
      } catch {
        r.file_size = 0;
      }
      return r;
    });
    res.json({ success: true, files: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: "Fetch failed" });
  }
});

router.get("/jobs/:userId", async (req, res) => {
  const userId = req.session?.user?.id;
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const [rows] = await db.query(
    `SELECT file_name, request_id, total, processed, valid, invalid, risky, status, uploaded_at
   FROM verifier_files
   WHERE user_id=? AND file_name IS NOT NULL AND file_name NOT LIKE 'Single API' AND file_name NOT LIKE 'Bulk API' AND file_name NOT LIKE 'Finder'
   ORDER BY uploaded_at DESC
   LIMIT 200`,
    [userId]
  );
  res.json(rows);
});

/**
 * GET /api/verifier/result/:email
 * Legacy wrapper: waits briefly for a result.
 */
router.get("/result/:email", async (req, res) => {
  const email = decodeURIComponent(req.params.email).toLowerCase();
  let row = null;

  // bounded polling: wait up to 8s (16×500ms)
  for (let i = 0; i < 16; i++) {
    const [rows] = await db.query(
      `SELECT email, status, reason, score, verified_at, request_id
         FROM email_verifications
        WHERE email=? AND smtp_checked=1
        ORDER BY id DESC
        LIMIT 1`,
      [email]
    );
    if (rows.length) {
      row = rows[0];
      break;
    }
    await new Promise((r) => setTimeout(r, 500));
  }

  if (row) {
    return res.json({ found: true, result: row });
  }
  return res.json({ found: false, message: "Result not ready" });
});

export default router;
