import db from '../config/db.js';
import { sendOtpEmail } from '../utils/mailer.js';

export const resendOtp = async (req, res) => {
  const email = req.session?.user?.email;
  if (!email) {
    return res.status(401).json({ success: false, message: 'Not authenticated' });
  }

  try {
    const [rows] = await db.execute('SELECT * FROM users WHERE email = ?', [email]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const user = rows[0];
    if (user.is_verified) {
      return res.status(400).json({ success: false, message: 'Email already verified' });
    }

    const newOtp = Math.floor(100000 + Math.random() * 900000).toString();
    await db.execute('UPDATE users SET otp_code = ? WHERE email = ?', [newOtp, email]);

    await sendOtpEmail(email, newOtp);

    res.status(200).json({ success: true, message: 'OTP resent successfully' });
  } catch (err) {
    console.error('Resend OTP error:', err);
    res.status(500).json({ success: false, message: 'Server error. Try again later.' });
  }
};
