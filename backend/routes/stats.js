// src/routes/stats.js
import express from 'express';
import db from '../config/db.js';

const router = express.Router();

// GET /stats/overview/:userId
router.get('/overview/:id', async (req, res) => {
    const { id } = req.params;
    try {
      const [[valid]] = await db.query('SELECT COUNT(*) as count FROM verifier_logs WHERE user_id = ? AND status = ?', [id, 'valid']);
      const [[invalid]] = await db.query('SELECT COUNT(*) as count FROM verifier_logs WHERE user_id = ? AND status = ?', [id, 'invalid']);
      const total = valid.count + invalid.count;
      const accuracy = total > 0 ? ((valid.count / total) * 100).toFixed(1) : 0;
  
      res.json({
        valid: valid.count,
        invalid: invalid.count,
        total,
        accuracy: parseFloat(accuracy)
      });
    } catch (err) {
      console.error("Error fetching stats:", err);
      res.status(500).json({ message: "Stats retrieval failed" });
    }
  });

export default router;
