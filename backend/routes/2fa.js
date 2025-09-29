// routes/2fa.js
import express from "express";
import speakeasy from "speakeasy";
import qrcode from "qrcode";
import db from "../config/db.js";
import sendMail from "../utils/sendMail.js";
import { getCreditsByUserId } from "../models/userModel.js";
import requireAuth from "../middleware/requireAuth.js";
import { sendOtpEmail } from "../utils/mailer.js";

const router = express.Router();

// Generate Microsoft Authenticator QR
router.post("/generate-totp", requireAuth, async (req, res) => {
  const userId = req.session.user?.id;
  const email = req.session.user?.email;
  if (!userId || !email) {
    return res.status(401).json({ error: "Unauthorized or missing session" });
  }

  try {
    const secret = speakeasy.generateSecret({ name: `EndBounce (${email})` });
    await db.query("UPDATE users SET two_fa_secret = ? WHERE id = ?", [
      secret.base32,
      userId,
    ]);

    qrcode.toDataURL(secret.otpauth_url, (err, dataUrl) => {
      if (err)
        return res.status(500).json({ error: "Failed to generate QR code" });
      res.json({ qrImage: dataUrl });
    });
  } catch (err) {
    res.status(500).json({ error: "Server error during TOTP generation" });
  }
});

// Verify TOTP code
router.post("/verify-totp", async (req, res) => {
  const { userId, token } = req.body;

  try {
    // Fetch user and secret
    const [[user]] = await db.query("SELECT * FROM users WHERE id = ?", [
      userId,
    ]);

    if (!user || !user.two_fa_secret) {
      return res.status(400).json({ error: "User not found or TOTP not set" });
    }

    // Verify TOTP token
    const isValid = speakeasy.totp.verify({
      secret: user.two_fa_secret,
      encoding: "base32",
      token,
    });

    if (!isValid) {
      return res.status(400).json({ error: "Invalid TOTP token" });
    }

    // ✅ Finalize login session
    const creditsData = await getCreditsByUserId(user.id);
    const credits =
      (creditsData?.total_credits || 0) - (creditsData?.used_credits || 0);

    req.session.user = {
      id: user.id,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      role: user.role,
      total_credits: creditsData?.total_credits || 0,
      used_credits: creditsData?.used_credits || 0,
    };

    await db.query(
      "INSERT INTO activity_logs (user_id, description, timestamp) VALUES (?, ?, NOW())",
      [user.id, `${user.role} (${user.email}) logged in via TOTP`]
    );
    await db.query(
      "UPDATE users SET two_fa_method = ?, otp_code = NULL, otp_expires_at = NULL WHERE id = ?",
      ["totp", user.id]
    );
    // Return user object
    res.json({ success: true, user: req.session.user });
  } catch (err) {
    console.error("❌ Error in verify-totp:", err);
    res.status(500).json({ error: "Server error during TOTP verification" });
  }
});

router.post("/send-email-otp", async (req, res) => {
  const { userId, email: emailFromBody } = req.body;
  const type = req.body.purpose === "setup" ? "2fa_setup" : "login";

  try {
    let email = emailFromBody;

    // ✅ If email wasn't sent in the request body, fetch from DB
    if (!email) {
      const [[user]] = await db.query("SELECT email FROM users WHERE id = ?", [
        userId,
      ]);
      if (!user) {
        return res.status(400).json({ error: "User not found" });
      }
      email = user.email;
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await db.query(
      "UPDATE users SET otp_code = ?, otp_expires_at = ? WHERE id = ?",
      [otp, expiresAt, userId]
    );

    const type = req.body.purpose === "setup" ? "2fa_setup" : "login";

    // use the reusable mailer
    await sendOtpEmail(email, otp, type);
    console.log(`✅ Email OTP sent to: ${email}`);
    res.json({ success: true });
  } catch (err) {
    console.error("🔥 SEND-EMAIL-OTP ERROR:", err);
    res.status(500).json({ error: "Failed to send email OTP" });
  }
});

// Verify Email OTP
router.post("/verify-email-otp", async (req, res) => {
  const { userId, otp } = req.body;

  try {
    const [[user]] = await db.query("SELECT * FROM users WHERE id = ?", [
      userId,
    ]);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    if (!otp || otp !== user.otp_code) {
      return res.status(400).json({ success: false, error: "Invalid OTP" });
    }

    if (new Date() > new Date(user.otp_expires_at)) {
      return res.status(400).json({ error: "OTP expired" });
    }

    const creditsData = await getCreditsByUserId(user.id);
    const credits =
      (creditsData?.total_credits || 0) - (creditsData?.used_credits || 0);

    req.session.user = {
      id: user.id,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      role: user.role,
      credits,
    };

    await db.query(
      "INSERT INTO activity_logs (user_id, description, timestamp) VALUES (?, ?, NOW())",
      [user.id, `${user.role} (${user.email}) logged in with Email OTP`]
    );

    await db.query(
      "UPDATE users SET two_fa_method = ?, otp_code = NULL, otp_expires_at = NULL WHERE id = ?",
      ["email", user.id]
    );

    res.json({
      success: true,
      message: "Email OTP verified successfully, 2FA enabled",
      user: req.session.user,
    });
  } catch (err) {
    console.error("Email OTP verification error:", err);
    res.status(500).json({ error: "OTP verification failed" });
  }
});

router.post("/disable-2fa", requireAuth, async (req, res) => {
  const userId = req.session.user?.id || req.body.userId;

  if (!userId) {
    return res
      .status(401)
      .json({ message: "Unauthorized: Missing session or userId" });
  }
  try {
    await db.query(
      "UPDATE users SET two_fa_method = ?, two_fa_secret = NULL, otp_code = NULL, otp_expires_at = NULL WHERE id = ?",
      ["none", userId]
    );
    res.json({ success: true, message: "2FA disabled successfully" });
  } catch (err) {
    console.error("Disable 2FA error:", err);
    res.status(500).json({ message: "Failed to disable 2FA" });
  }
});

router.post("/2fa/complete-login", async (req, res) => {
  const { userId } = req.body;

  try {
    const [[user]] = await db.query("SELECT * FROM users WHERE id = ?", [
      userId,
    ]);

    const creditsData = await getCreditsByUserId(userId);
    const credits =
      (creditsData?.total_credits || 0) - (creditsData?.used_credits || 0);

    await db.query(
      "INSERT INTO activity_logs (user_id, description, timestamp) VALUES (?, ?, NOW())",
      [userId, `${user.role} (${user.email}) logged in via 2FA`]
    );

    req.session.user = {
      id: user.id,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      role: user.role,
      credits,
    };

    res.json({ success: true, user: req.session.user });
  } catch (err) {
    console.error("2FA login complete error:", err);
    res.status(500).json({ message: "Login finalization failed" });
  }
});

export default router;
