import express from 'express';
import db from '../config/db.js';
import bcrypt from 'bcrypt';
const router = express.Router();

// ✅ GET profile by userId
router.post('/get-profile', async (req, res) => {
  const { userId } = req.body;

  try {
    const [rows] = await db.query(
      'SELECT first_name, last_name, email, title, phone, two_fa_method FROM users WHERE id = ?',
      [userId]
    );

    if (rows.length === 0) return res.status(404).json({ message: 'User not found' });
    res.json(rows[0]);
  } catch (err) {
    console.error('Get Profile Error:', err);
    res.status(500).json({ message: 'Internal Server Error' });
  }
});


// ✅ PUT update profile by userId
router.put('/update-profile', async (req, res) => {
  const { userId, first_name, last_name, title, phone } = req.body;

  try {
    const [result] = await db.query(
      'UPDATE users SET first_name = ?, last_name = ?, title = ?, phone = ? WHERE id = ?',
      [first_name, last_name, title, phone, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'User not found or no changes made' });
    }

    res.json({ success: true, message: 'Profile updated successfully' });
  } catch (err) {
    console.error('SQL Error:', err);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});


// ✅ DELETE user account by userId
router.delete('/delete-account', async (req, res) => {
  const { userId } = req.body;
  try {
    await db.query('DELETE FROM users WHERE id = ?', [userId]);
    res.json({ success: true, message: 'Account deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete account' });
  }
});

router.post('/change-password', async (req, res) => {
  const { userId, currentPassword, newPassword } = req.body;

  try {
    const [rows] = await db.query('SELECT password FROM users WHERE id = ?', [userId]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const existingPassword = rows[0].password;

    const match = await bcrypt.compare(currentPassword, existingPassword);
    if (!match) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }

    const hashedNewPassword = await bcrypt.hash(newPassword, 10);
    await db.query('UPDATE users SET password = ? WHERE id = ?', [hashedNewPassword, userId]);

    res.json({ success: true, message: 'Password updated successfully' });
  } catch (err) {
    console.error('Password change error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
