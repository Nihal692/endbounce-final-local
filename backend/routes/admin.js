import express from 'express';
import db from '../config/db.js';

const router = express.Router();

// ✅ GET: Sub-users of an admin (max 2)
router.get('/my-users/:adminId', async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM users WHERE created_by = ? LIMIT 2',
      [req.params.adminId]
    );
    res.json(rows);
  } catch (err) {
    console.error('Error fetching sub-users:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ✅ POST: Create a new sub-user (max 2 per admin)
router.post('/create-user', async (req, res) => {
  const {
    first_name,
    last_name,
    email,
    password,
    title,
    company,
    phone,
    admin_id
  } = req.body;

  try {
    // Check sub-user count
    const [[{ count }]] = await db.query(
      'SELECT COUNT(*) AS count FROM users WHERE created_by = ?',
      [admin_id]
    );

    if (count >= 2) {
      return res.status(400).json({ error: 'Max 2 users allowed per admin' });
    }

    // Insert new user
    await db.query(
      `INSERT INTO users 
        (first_name, last_name, email, password, title, company, phone, role, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'user', ?)`,
      [first_name, last_name, email, password, title, company, phone, admin_id]
    );

    res.json({ success: true, message: 'Sub-user created' });
  } catch (err) {
    console.error('Error creating sub-user:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ✅ POST: Assign credits to a sub-user
// router.post('/assign-credits', async (req, res) => {
//   const { user_id, credits } = req.body;

//   try {
//     await db.query(
//       `INSERT INTO credits (user_id, total_credits, used_credits)
//        VALUES (?, ?, 0)
//        ON DUPLICATE KEY UPDATE total_credits = ?`,
//       [user_id, credits, credits]
//     );

//     res.json({ success: true, message: 'Credits assigned' });
//   } catch (err) {
//     console.error('Error assigning credits:', err);
//     res.status(500).json({ error: 'Server error' });
//   }
// });

// ✅ Soft delete (deactivate user)
router.patch('/users/:id/deactivate', async (req, res) => {
  try {
    await db.query('UPDATE users SET is_active = 0 WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'User deactivated' });
  } catch (err) {
    console.error('Error deactivating user:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ✅ Reactivate user
router.patch('/users/:id/reactivate', async (req, res) => {
  try {
    // check how many active sub-users admin already has
    const [[{ count }]] = await db.query(
      'SELECT COUNT(*) AS count FROM users WHERE created_by = ? AND is_active = 1',
      [req.body.admin_id]
    );
    if (count >= 2) {
      return res.status(400).json({ error: 'Max 2 active users allowed' });
    }

    await db.query('UPDATE users SET is_active = 1 WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'User reactivated' });
  } catch (err) {
    console.error('Error reactivating user:', err);
    res.status(500).json({ error: 'Server error' });
  }
});


export default router;
