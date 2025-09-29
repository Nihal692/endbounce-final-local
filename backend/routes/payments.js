import express from 'express';
import db from '../config/db.js';

const router = express.Router();

router.get('/history/:userId', async (req, res) => {
  const { userId } = req.params;

  try {
    const [rows] = await db.query(
      'SELECT * FROM payments WHERE user_id = ? ORDER BY payment_date DESC',
      [userId]
    );
    res.json(rows);
  } catch (err) {
    console.error('Payment history error:', err);
    res.status(500).json({ error: 'Failed to fetch payment history' });
  }
});

export default router;
