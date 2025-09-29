import db from "../config/db.js";

export const verifyOtp = async (req, res) => {
  // ✅ Use email from body OR session
  const email = req.session?.user?.email || req.body.email;
  const { otp } = req.body;

  if (!email) {
    return res
      .status(400)
      .json({ success: false, message: "Email is required" });
  }

  try {
    const [users] = await db.execute("SELECT * FROM users WHERE email = ?", [
      email,
    ]);
    if (users.length === 0) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    const user = users[0];

    if (user.is_verified) {
      return res
        .status(400)
        .json({ success: false, message: "User already verified" });
    }

    if (user.otp_code !== otp) {
      return res.status(400).json({ success: false, message: "Invalid OTP" });
    }

    // ✅ Update and also refresh session user
    await db.execute(
      "UPDATE users SET is_verified = 1, otp_code = NULL WHERE email = ?",
      [email]
    );
    req.session.user = {
      ...req.session.user,
      is_verified: 1,
      otp_code: null,
    };

    res.status(200).json({
      success: true,
      message: "Email verified successfully. Please log in.",
    });
  } catch (err) {
    console.error("OTP verification error:", err);
    res
      .status(500)
      .json({ success: false, message: "Server error. Please try again." });
  }
};
