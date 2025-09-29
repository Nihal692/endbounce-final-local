// backend/routes/credits.js
import express from "express";
import db from "../config/db.js";
import { Parser } from "json2csv";
import { format } from "date-fns";

const router = express.Router();

/**
 * POST /api/credits/use
 * Body: { user_id: number, credits_used: number, feature: string, request_id?: string }
 * Deduct from the admin's shared pool (admin if self, else creator) and log usage.
 */
router.post("/use", async (req, res) => {
  try {
    const userId = Number(req.body?.user_id);
    const creditsUsed = Number(req.body?.credits_used);
    const feature = (req.body?.feature || "").trim();
    const requestId = req.body?.request_id || null; // optional

    if (!Number.isInteger(userId) || userId <= 0) {
      return res
        .status(400)
        .json({ error: "user_id must be a positive integer" });
    }
    if (!Number.isFinite(creditsUsed) || creditsUsed <= 0) {
      return res
        .status(400)
        .json({ error: "credits_used must be a positive number" });
    }
    if (!feature) {
      return res.status(400).json({ error: "feature is required" });
    }

    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      // Always fetch the caller; do not assume req.user
      const [[userRow]] = await conn.query(
        "SELECT id, role, created_by FROM users WHERE id = ?",
        [userId]
      );
      if (!userRow) {
        await conn.rollback();
        return res.status(404).json({ error: "User not found" });
      }

      const adminId =
        userRow.role === "admin" ? userRow.id : userRow.created_by;

      // Lock the admin credits row
      const [[creditRow]] = await conn.query(
        "SELECT total_credits, used_credits FROM credits WHERE user_id = ? FOR UPDATE",
        [adminId]
      );
      if (!creditRow) {
        await conn.rollback();
        return res
          .status(404)
          .json({ error: "Credits not set up for this admin" });
      }

      const remaining =
        Number(creditRow.total_credits) - Number(creditRow.used_credits);
      if (creditsUsed > remaining) {
        await conn.rollback();
        return res.status(400).json({ error: "Not enough credits available" });
      }

      await conn.query(
        "UPDATE credits SET used_credits = used_credits + ? WHERE user_id = ?",
        [creditsUsed, adminId]
      );

      // If your table has request_id, keep it; if not, the column will be ignored by your schema.
      // (Your ingest route already writes logs with request_id; this one is a generic debit.)
      const logSqlHasRequestId =
        "INSERT INTO credit_usage_logs (admin_id, used_by, feature, credits_used, used_at, request_id) VALUES (?, ?, ?, ?, NOW(), ?)";
      const logSqlNoRequestId =
        "INSERT INTO credit_usage_logs (admin_id, used_by, feature, credits_used, used_at) VALUES (?, ?, ?, ?, NOW())";

      try {
        await conn.query(logSqlHasRequestId, [
          adminId,
          userId,
          feature,
          creditsUsed,
          requestId,
        ]);
      } catch (e) {
        // Fallback for schemas without request_id column
        await conn.query(logSqlNoRequestId, [
          adminId,
          userId,
          feature,
          creditsUsed,
        ]);
      }

      await conn.commit();
      return res.json({ success: true });
    } catch (err) {
      await conn.rollback();
      console.error("Credit deduction error:", err);
      return res.status(500).json({ error: "Server error" });
    } finally {
      conn.release();
    }
  } catch (e) {
    console.error("Credit deduction error (outer):", e);
    return res.status(500).json({ error: "Server error" });
  }
});

/**
 * GET /api/credits/logs/:adminId?range=today|yesterday|week|month&startDate=YYYY-MM-DD&endDate=YYYY-MM-DD&page=&limit=
 */
router.get("/logs/:adminId", async (req, res) => {
  try {
    const adminId = Number(req.params.adminId);
    if (!Number.isInteger(adminId) || adminId <= 0) {
      return res
        .status(400)
        .json({ error: "adminId must be a positive integer" });
    }

    const range = (req.query.range || "").toString();
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(1000, Math.max(1, Number(req.query.limit) || 100));
    const offset = (page - 1) * limit;

    const startDate = req.query.startDate || req.query.start_date || null;
    const endDate = req.query.endDate || req.query.end_date || null;

    let dateSql = "";
    const params = [adminId];

    if (range === "today") {
      dateSql = "AND DATE(log.used_at) = CURDATE()";
    } else if (range === "yesterday") {
      dateSql = "AND DATE(log.used_at) = CURDATE() - INTERVAL 1 DAY";
    } else if (range === "week") {
      dateSql = "AND YEARWEEK(log.used_at, 1) = YEARWEEK(CURDATE(), 1)";
    } else if (range === "month") {
      dateSql =
        "AND MONTH(log.used_at) = MONTH(CURDATE()) AND YEAR(log.used_at) = YEAR(CURDATE())";
    } else if (startDate && endDate) {
      dateSql = "AND DATE(log.used_at) BETWEEN ? AND ?";
      params.push(startDate, endDate);
    }

    params.push(limit, offset);

    const [rows] = await db.query(
      `
  (
    SELECT 
      vf.id,
      vf.request_id,
      vf.file_name,
      vf.stored_file_name,
      vf.uploaded_at AS used_at,
      vf.total,
      vf.processed AS credits_used,
      vf.valid,
      vf.invalid,
      vf.risky,
      vf.status,
      'verifier' AS feature,
      u.first_name,
      u.last_name,
      u.email
    FROM verifier_files vf
    JOIN users u ON u.id = vf.user_id
    WHERE (u.id = ? OR u.created_by = ?)
      ${dateSql.replace(/log\.used_at/g, "vf.uploaded_at")}
  )
  UNION ALL
  (
    SELECT 
      log.id,
      log.request_id,
      NULL AS file_name,
      NULL AS stored_file_name,
      log.used_at,
      NULL AS total,
      log.credits_used,
      NULL AS valid,
      NULL AS invalid,
      NULL AS risky,
      NULL AS status,
      log.feature,
      u.first_name,
      u.last_name,
      u.email
    FROM credit_usage_logs log
    JOIN users u ON u.id = log.used_by
    WHERE log.admin_id = ?
      AND log.feature <> 'verifier'
      ${dateSql}
  )
  ORDER BY used_at DESC
  LIMIT ? OFFSET ?
  `,
      [adminId, adminId, adminId, ...params.slice(1)]
    );
    // Count total logs (without LIMIT/OFFSET)
    const [[{ totalLogs }]] = await db.query(
      `
  SELECT COUNT(*) as totalLogs FROM (
    (
      SELECT vf.id
      FROM verifier_files vf
      JOIN users u ON u.id = vf.user_id
      WHERE (u.id = ? OR u.created_by = ?)
      ${dateSql.replace(/log\.used_at/g, "vf.uploaded_at")}
    )
    UNION ALL
    (
      SELECT log.id
      FROM credit_usage_logs log
      JOIN users u ON u.id = log.used_by
      WHERE log.admin_id = ?
        AND log.feature <> 'verifier'
        ${dateSql}
    )
  ) as combined
  `,
      [adminId, adminId, adminId, ...params.slice(1, -2)] // exclude limit+offset from count params
    );

    // Sum total credits
    const [[{ totalCreditsUsed }]] = await db.query(
      `
  SELECT COALESCE(SUM(credits_used),0) as totalCreditsUsed FROM (
    (
      SELECT vf.processed as credits_used
      FROM verifier_files vf
      JOIN users u ON u.id = vf.user_id
      WHERE (u.id = ? OR u.created_by = ?)
      ${dateSql.replace(/log\.used_at/g, "vf.uploaded_at")}
    )
    UNION ALL
    (
      SELECT log.credits_used
      FROM credit_usage_logs log
      JOIN users u ON u.id = log.used_by
      WHERE log.admin_id = ?
        AND log.feature <> 'verifier'
        ${dateSql}
    )
  ) as combined
  `,
      [adminId, adminId, adminId, ...params.slice(1, -2)]
    );

    const totalPages = Math.ceil(totalLogs / limit);

    return res.json({
      logs: rows,
      totalLogs,
      totalCreditsUsed,
      totalPages,
    });
  } catch (err) {
    console.error("Error fetching logs:", err);
    return res.status(500).json({ error: "Server error" });
  }
});

/**
 * GET /api/credits/:userId
 * Returns the credits for the admin pool that the user belongs to.
 */
router.get("/:userId", async (req, res) => {
  try {
    const userId = Number(req.params.userId);
    if (!Number.isInteger(userId) || userId <= 0) {
      return res
        .status(400)
        .json({ message: "userId must be a positive integer" });
    }

    const [[userRow]] = await db.query(
      "SELECT id, role, created_by FROM users WHERE id = ?",
      [userId]
    );
    if (!userRow) {
      return res.status(404).json({ message: "User not found" });
    }

    const creditOwnerId =
      userRow.role === "admin" ? userRow.id : userRow.created_by;

    const [[credits]] = await db.query(
      "SELECT total_credits, used_credits FROM credits WHERE user_id = ?",
      [creditOwnerId]
    );

    if (!credits) {
      // Return zeros (or 404) — choose what fits your UX better
      return res.json({ total_credits: 0, used_credits: 0, remaining: 0 });
    }

    const total = Number(credits.total_credits) || 0;
    const used = Number(credits.used_credits) || 0;
    const remaining = total - used;

    return res.json({ total_credits: total, used_credits: used, remaining });
  } catch (error) {
    console.error("Error fetching credits:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
});

/**
 * GET /api/credits/logs/:adminId/export
 * Optional query: range, startDate, endDate
 */
router.get("/logs/:adminId/export", async (req, res) => {
  try {
    const adminId = Number(req.params.adminId);
    if (!Number.isInteger(adminId) || adminId <= 0) {
      return res
        .status(400)
        .json({ error: "adminId must be a positive integer" });
    }

    const range = (req.query.range || "").toString();
    const startDate = req.query.startDate || req.query.start_date || null;
    const endDate = req.query.endDate || req.query.end_date || null;

    let dateSqlVF = "";
    let dateSqlLog = "";
    const paramsVF = [adminId, adminId]; // for verifier_files
    const paramsLog = [adminId]; // for credit_usage_logs

    if (range === "today") {
      dateSqlVF = "AND DATE(vf.uploaded_at) = CURDATE()";
      dateSqlLog = "AND DATE(log.used_at) = CURDATE()";
    } else if (range === "yesterday") {
      dateSqlVF = "AND DATE(vf.uploaded_at) = CURDATE() - INTERVAL 1 DAY";
      dateSqlLog = "AND DATE(log.used_at) = CURDATE() - INTERVAL 1 DAY";
    } else if (range === "week") {
      dateSqlVF = "AND YEARWEEK(vf.uploaded_at, 1) = YEARWEEK(CURDATE(), 1)";
      dateSqlLog = "AND YEARWEEK(log.used_at, 1) = YEARWEEK(CURDATE(), 1)";
    } else if (range === "month") {
      dateSqlVF =
        "AND MONTH(vf.uploaded_at) = MONTH(CURDATE()) AND YEAR(vf.uploaded_at) = YEAR(CURDATE())";
      dateSqlLog =
        "AND MONTH(log.used_at) = MONTH(CURDATE()) AND YEAR(log.used_at) = YEAR(CURDATE())";
    } else if (startDate && endDate) {
      dateSqlVF = "AND DATE(vf.uploaded_at) BETWEEN ? AND ?";
      dateSqlLog = "AND DATE(log.used_at) BETWEEN ? AND ?";
      paramsVF.push(startDate, endDate);
      paramsLog.push(startDate, endDate);
    }

    const [rows] = await db.query(
      `
  (
  SELECT 
    vf.id,
    vf.request_id,
    vf.file_name,
    vf.stored_file_name,
    vf.uploaded_at AS used_at,
    vf.total,
    vf.processed AS credits_used,
    vf.valid,
    vf.invalid,
    vf.risky,
    vf.status,
    'verifier' AS feature,
    u.first_name,
    u.last_name,
    u.email
  FROM verifier_files vf
  JOIN users u ON u.id = vf.user_id
  WHERE (u.id = ? OR u.created_by = ?)
    ${dateSqlVF}
)
UNION ALL
(
  SELECT 
    log.id,
    log.request_id,
    NULL AS file_name,
    NULL AS stored_file_name,
    log.used_at,
    NULL AS total,
    log.credits_used,
    NULL AS valid,
    NULL AS invalid,
    NULL AS risky,
    NULL AS status,
    log.feature,
    u.first_name,
    u.last_name,
    u.email
  FROM credit_usage_logs log
  JOIN users u ON u.id = log.used_by
  WHERE log.admin_id = ?
    AND log.feature <> 'verifier'  -- 👈 add this back
    ${dateSqlLog}
)
ORDER BY used_at DESC
  `,
      [...paramsVF, ...paramsLog] // ✅ Correct param binding
    );

    const fields = [
      "id",
      "request_id",
      "file_name",
      "stored_file_name",
      "used_at",
      "total",
      "credits_used",
      "valid",
      "invalid",
      "risky",
      "status",
      "feature",
      "first_name",
      "last_name",
      "email",
    ];
    const parser = new Parser({ fields });
    const csv = parser.parse(rows);

    res.header("Content-Type", "text/csv");
    res.attachment(`credit-logs-${format(new Date(), "yyyy-MM-dd")}.csv`);
    return res.send(csv);
  } catch (err) {
    console.error("Export error:", err);
    return res.status(500).json({ error: "Server error" });
  }
});

export default router;
