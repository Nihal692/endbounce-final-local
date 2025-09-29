// routes/watchdog.js
import path from "path";
import dotenv from "dotenv";
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

import db from "../config/db.js";

/**
 * How it works (request-level):
 * - Finds jobs (verifier_files) that are 'queued' or 'running'
 * - For each job, count remaining rows (smtp_checked=0)
 * - Only finish a job if EITHER:
 *    (A) at least one chunk ever 'ran' (started), and last chunk update is stale, OR
 *    (B) all chunks are already 'done' (but rows still unchecked) → finish immediately
 * - Marks remaining rows as risky/timeout, updates counters & credits, sets job=completed.
 */

const CHECK_EVERY_MS = parseInt(
  process.env.WATCHDOG_INTERVAL_MS || "15000",
  10
); // 15s
const STALE_AFTER_SEC = parseInt(
  process.env.WATCHDOG_STALE_AFTER_SEC || "90",
  10
); // 90s

function logCfg() {
  console.log(
    "🔌 DB config loaded:",
    JSON.stringify(
      {
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        name: process.env.DB_NAME,
      },
      null,
      0
    )
  );
}
logCfg();

// small helper to retry tiny tx on deadlocks
async function withRetry(fn, max = 3) {
  let n = 0;
  for (;;) {
    try {
      return await fn();
    } catch (e) {
      const deadlock =
        e?.code === "ER_LOCK_DEADLOCK" || e?.code === "ER_LOCK_WAIT_TIMEOUT";
      if (!deadlock || ++n >= max) throw e;
      await new Promise((r) => setTimeout(r, 150 * n));
    }
  }
}

async function findCandidates() {
  const [rows] = await db.query(
    `
    SELECT
      vf.request_id,
      vf.user_id,
      u.role,
      u.created_by,
      COUNT(ev.id) AS remaining,
      COALESCE(MAX(ev.verified_at), vf.uploaded_at) AS last_ev_ts
    FROM verifier_files vf
    JOIN users u ON u.id = vf.user_id
    JOIN email_verifications ev
      ON ev.request_id = vf.request_id AND ev.smtp_checked = 0
    GROUP BY vf.request_id, vf.user_id, u.role, u.created_by
    HAVING remaining > 0
    ORDER BY vf.uploaded_at ASC
    LIMIT 50
  `
  );
  return rows;
}

function shouldForceFinish(jobRow) {
  const { last_ev_ts } = jobRow;

  // If no unchecked rows → nothing to do
  if (!jobRow.remaining) return false;

  // If no progress for N seconds → finish
  const last = new Date(last_ev_ts).getTime();
  return Date.now() - last >= STALE_AFTER_SEC * 1000;
}

async function forceFinishJob(job) {
  // Determine the admin who owns the shared credit pool
  const adminId = job.role === "admin" ? job.user_id : job.created_by;

  // 1) Mark any remaining rows as risky/timeout
  const [upd] = await db.query(
    `
    UPDATE email_verifications
       SET status='risky',
           reason=COALESCE(reason, 'timeout'),
           smtp_checked=1,
           verified_at=NOW()
     WHERE request_id=? AND smtp_checked=0
  `,
    [job.request_id]
  );
  const forced = upd.affectedRows || 0;
  if (forced === 0) return 0;

  // 2) Ensure all chunks are 'done' (clean-up)
  await db.query(
    `UPDATE verification_chunks
        SET status='done'
      WHERE request_id=? AND status IN ('queued','running')`,
    [job.request_id]
  );

  // 3) Update counters from email_verifications
  await db.query(
    `
    UPDATE verifier_files vf
    JOIN (
      SELECT request_id,
             COUNT(*) AS processed,
             SUM(status='valid')   AS valid,
             SUM(status='invalid') AS invalid,
             SUM(status='risky')   AS risky
      FROM email_verifications
      WHERE request_id=? AND smtp_checked=1
    ) agg ON vf.request_id = agg.request_id
    SET vf.processed = agg.processed,
        vf.valid     = agg.valid,
        vf.invalid   = agg.invalid,
        vf.risky     = agg.risky,
        vf.status    = 'completed'
  `,
    [job.request_id]
  );

  // 4) Credits – mirror what /ingest does:
  //    release holds + increment used_credits + usage log
  await withRetry(async () => {
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      // Grab hold (if exists)
      const [[hold]] = await conn.query(
        `SELECT admin_id, user_id FROM credit_holds WHERE request_id=? FOR UPDATE`,
        [job.request_id]
      );

      if (hold) {
        await conn.query(
          `INSERT INTO credit_usage_logs (admin_id, used_by, feature, credits_used, used_at, request_id)
           VALUES (?,?, 'verifier', ?, NOW(), ?)`,
          [hold.admin_id, hold.user_id, forced, job.request_id]
        );
        await conn.query(
          `UPDATE credit_holds SET units_released = units_released + ? WHERE request_id=?`,
          [forced, job.request_id]
        );
        await conn.query(
          `UPDATE credits SET used_credits = used_credits + ? WHERE user_id = ?`,
          [forced, hold.admin_id]
        );
      } else {
        // Safety: if no hold row (e.g., legacy), still charge the admin pool
        await conn.query(
          `INSERT INTO credit_usage_logs (admin_id, used_by, feature, credits_used, used_at, request_id)
           VALUES (?,?, 'verifier', ?, NOW(), ?)`,
          [adminId, job.user_id, forced, job.request_id]
        );
        await conn.query(
          `UPDATE credits SET used_credits = used_credits + ? WHERE user_id = ?`,
          [forced, adminId]
        );
      }

      await conn.commit();
      conn.release();
    } catch (e) {
      await conn.rollback();
      conn.release();
      throw e;
    }
  });

  return forced;
}

async function tick() {
  try {
    const candidates = await findCandidates();
    if (!candidates.length) return;

    for (const job of candidates) {
      if (!shouldForceFinish(job)) continue;

      console.log(
        `⚠️  Finishing job ${job.request_id} (remaining=${job.remaining}, pending_chunks=${job.pending_chunks}, ran_chunks=${job.ran_chunks})`
      );

      const forced = await forceFinishJob(job);
      if (forced > 0) {
        console.log(
          `✅ Job ${job.request_id}: forced ${forced} emails → completed.`
        );
      }
    }
  } catch (err) {
    console.error("❌ Watchdog error:", err?.message || err);
  }
}

function loop() {
  tick().finally(() => setTimeout(loop, CHECK_EVERY_MS));
}

console.log("🐕 Watchdog started (request-level finisher)…");
loop();

// optional: keepalive pings (useful to detect env mis-loads)
setInterval(async () => {
  try {
    await db.query("SELECT 1");
    // console.log("✓ DB keepalive", new Date().toISOString());
  } catch (e) {
    console.error("❌ DB keepalive failed:", e);
  }
}, 60000);
