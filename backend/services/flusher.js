import dotenv from "dotenv";
import path from "path";
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

import db from "../config/db.js";
import { getRedis } from "../utils/redis.js";

const UPSERT_SLICE = parseInt(process.env.INGEST_SLICE || "200");
const REDIS_QUEUE = process.env.REDIS_RESULT_QUEUE || "verifier_results";
const TX_MAX_RETRIES = parseInt(process.env.INGEST_RETRIES || "3");

async function withRetry(fn) {
  let n = 0;
  for (;;) {
    try {
      return await fn();
    } catch (e) {
      const deadlock =
        e?.code === "ER_LOCK_DEADLOCK" || e?.code === "ER_LOCK_WAIT_TIMEOUT";
      if (!deadlock || ++n >= TX_MAX_RETRIES) throw e;
      await new Promise((r) => setTimeout(r, 150 * n));
    }
  }
}

async function processResultBatch(batch) {
  const conn = await db.getConnection();
  try {
    // results are grouped by request_id + chunk_id
    const { request_id, chunk_id, results } = batch;
    const cId = Number(chunk_id);

    // step 1: upsert email_verifications
    const safeResults = results || [];

    // step 2: update chunk + job stats + credits
    await withRetry(async () => {
      await conn.beginTransaction();

      await conn.query(
        `UPDATE verification_chunks
           SET status='done'
         WHERE request_id=? AND chunk_id=?`,
        [request_id, cId]
      );

      await conn.query(
        `UPDATE verifier_files vf
         JOIN (
           SELECT request_id,
                  COUNT(*) AS processed,
                  SUM(status='valid')   AS valid,
                  SUM(status='invalid') AS invalid,
                  SUM(status='risky')   AS risky
           FROM email_verifications
           WHERE request_id=? AND smtp_checked=1
         ) agg ON vf.request_id=agg.request_id
         SET vf.processed=agg.processed,
             vf.valid=agg.valid,
             vf.invalid=agg.invalid,
             vf.risky=agg.risky,
             vf.status=IF(vf.status='queued','running',vf.status)`,
        [request_id]
      );

      // release credits
      // release credits
      const [[hold]] = await conn.query(
        `SELECT admin_id,user_id,feature FROM credit_holds WHERE request_id=? FOR UPDATE`,
        [request_id]
      );

      if (hold) {
        const feat = (hold.feature || "").toLowerCase();

        if (feat === "finder") {
          // ⚡ Finder: skip per-email deduction (flat 5 already handled in finder.js)
          console.log(
            `⚡ Skipping per-email deduction for Finder request ${request_id}`
          );
          await conn.query(
            `UPDATE credit_holds
         SET units_released = units_released + ?
       WHERE request_id=?`,
            [safeResults.length, request_id]
          );
        } else {
          // Normal verifier → per-email deduction
          await conn.query(
            `INSERT INTO credit_usage_logs (admin_id,used_by,feature,credits_used,used_at,request_id)
       VALUES (?,?, 'verifier', ?, NOW(), ?)`,
            [hold.admin_id, hold.user_id, safeResults.length, request_id]
          );
          await conn.query(
            `UPDATE credit_holds
          SET units_released = units_released + ?
        WHERE request_id=?`,
            [safeResults.length, request_id]
          );
          await conn.query(
            `UPDATE credits
          SET used_credits = used_credits + ?
        WHERE user_id=?`,
            [safeResults.length, hold.admin_id]
          );
        }
      }

      // finalize file if no chunks pending
      const [[rem]] = await conn.query(
        `SELECT COUNT(*) AS pending
           FROM verification_chunks
          WHERE request_id=? AND status IN ('queued','running')`,
        [request_id]
      );
      if (rem.pending === 0) {
        await conn.query(
          `UPDATE verifier_files
              SET status='completed'
            WHERE request_id=? AND status<>'cancelled'`,
          [request_id]
        );
      }

      await conn.commit();
    });

    conn.release();
  } catch (e) {
    conn.release();
    console.error("❌ Flusher error:", e);
  }
}

async function start() {
  const redis = await getRedis();
  console.log(`🚀 Flusher listening on Redis queue: ${REDIS_QUEUE}`);

  while (true) {
    try {
      // blocking pop (BRPOP = [key, value])
      const data = await redis.brpop(REDIS_QUEUE, 0);
      if (!data) continue;

      const raw = JSON.parse(data[1]);
      // { request_id, chunk_id, results: [ ... ] }
      await processResultBatch(raw);
    } catch (err) {
      console.error("Flusher loop error:", err.message);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
}

start();
