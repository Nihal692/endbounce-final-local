import db from '../config/db.js'; // Adjust if you use another DB file

export const getUserByEmail = async (email) => {
  try {
    const [rows] = await db.execute('SELECT * FROM users WHERE email = ?', [email]);
    return rows[0] || null;
  } catch (err) {
    console.error('Error in getUserByEmail:', err);
    throw err;
  }
};

export const getCreditsByUserId = async (userId) => {
    try {
      const [rows] = await db.execute('SELECT * FROM credits WHERE user_id = ?', [userId]);
      console.log('✅ getCreditsByUserId rows:', rows); // ADD THIS LINE
      return rows[0] || { total_credits: 0, used_credits: 0 };
    } catch (err) {
      console.error('❌ Error in getCreditsByUserId:', err);
      throw err;
    }
  };